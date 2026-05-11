/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  History, 
  Scale, 
  ShieldCheck, 
  LayoutDashboard, 
  List, 
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  Briefcase,
  Home,
  Coins,
  Gem,
  Car,
  Database,
  Handshake,
  AlertTriangle,
  Info,
  ChevronDown,
  Globe,
  UserCheck,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Eye,
  LogOut,
  Mail,
  Lock,
  Calendar,
  Phone,
  MapPin,
  Star
} from 'lucide-react';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth } from './lib/firebase';
import * as dbService from './services/db';

import { Pricing } from "./components/Pricing";
import { PropertyEntry, PropertyCategory, OwnershipStatus, HistoryLog, Priority, Beneficiary, UserProfile } from "./types";

const CATEGORY_ICONS: Record<PropertyCategory, any> = {
  [PropertyCategory.REAL_ESTATE]: Home,
  [PropertyCategory.CASH_AND_SAVINGS]: Coins,
  [PropertyCategory.GOLD_AND_JEWELRY]: Gem,
  [PropertyCategory.VEHICLES]: Car,
  [PropertyCategory.DIGITAL_ASSETS]: Database,
  [PropertyCategory.BUSINESS_INTERESTS]: Briefcase,
  [PropertyCategory.TRUSTS_AND_AMANAH]: ShieldCheck,
  [PropertyCategory.DEBTS_AND_LIABILITIES]: AlertTriangle,
  [PropertyCategory.OTHER]: Info,
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [properties, setProperties] = useState<PropertyEntry[]>([]);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isAuthSignUp, setIsAuthSignUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authDisplayName, setAuthDisplayName] = useState("");
  const [authDob, setAuthDob] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authLocation, setAuthLocation] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingDetailId, setViewingDetailId] = useState<string | null>(null);
  const [viewingHistoryId, setViewingHistoryId] = useState<string | null>(null);
  const [propertyHistory, setPropertyHistory] = useState<HistoryLog[]>([]);
  const [propertyToDeleteId, setPropertyToDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OwnershipStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<PropertyCategory | "all">("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [view, setView] = useState<"dashboard" | "list" | "wasiyyah" | "records" | "debts" | "profile" | "pricing">("dashboard");
  const [trustee, setTrustee] = useState({ name: "", email: "", phoneNumber: "", contactDetail: "" });
  const [isTrusteeLocked, setIsTrusteeLocked] = useState(false);
  const [missedCheckins, setMissedCheckins] = useState(0);
  const [isAccountEscalated, setIsAccountEscalated] = useState(false);
  const [isTrusteeView, setIsTrusteeView] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [isBeneficiaryModalOpen, setIsBeneficiaryModalOpen] = useState(false);
  const [editingBeneficiaryId, setEditingBeneficiaryId] = useState<string | null>(null);
  const [isTransferConfirmOpen, setIsTransferConfirmOpen] = useState(false);
  const [transferPassword, setTransferPassword] = useState("");
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [newBeneficiary, setNewBeneficiary] = useState<Partial<Beneficiary>>({
    name: "",
    relationship: "",
    allocation: "",
    email: "",
    phoneNumber: "",
    contact: ""
  });

  // New Property State
  const [newProperty, setNewProperty] = useState<Partial<PropertyEntry>>({
    name: "",
    description: "",
    category: PropertyCategory.REAL_ESTATE,
    status: OwnershipStatus.IN_CUSTODY,
    priority: Priority.MEDIUM,
    value: 0,
    currency: "USD",
    notes: "",
    dueDate: "",
  });

  // Authentication Logic
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        dbService.testConnection();
        // Listen to user profile for subscription updates
        const unsubProfile = dbService.listenToUserRecord(u.uid, (data) => {
          setProfileData(data);
          if (data.subscriptionStatus === 'premium') {
            // Optional: toast.success("Premium features active");
          }
        });
        
        // Check for checkout success
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('session_id')) {
          toast.success("Welcome to Premium! Your vault is now fully protected.");
          window.history.replaceState({}, document.title, "/");
        }

        setView("dashboard"); // Automatically take user to Possessions dashboard on login
        return () => unsubProfile();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return toast.error("Email and password are required");
    
    setIsSubmitting(true);
    try {
      if (isAuthSignUp) {
        if (!authDisplayName || !authDob || !authPhone || !authLocation) {
          setIsSubmitting(false);
          return toast.error("Please fill in all profile details");
        }
        
        const userCredential = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        
        // Update Firebase Auth Profile
        await updateProfile(userCredential.user, { displayName: authDisplayName });
        
        // Save additional details to Firestore
        await dbService.syncUserRecord(userCredential.user.uid, {
          displayName: authDisplayName,
          email: authEmail,
          dateOfBirth: authDob,
          phoneNumber: authPhone,
          location: authLocation,
          updatedAt: new Date().toISOString()
        });
        
        toast.success("Account created successfully. Welcome!");
      } else {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
        toast.success("Welcome back to your registry");
      }
      // Redirection is handled by onAuthStateChanged
    } catch (error: any) {
      console.error(error);
      let message = "Authentication failed. Check your credentials.";
      
      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
        message = "Invalid email or password. Please check your details or Sign Up if you don't have an account.";
      } else if (error.code === 'auth/wrong-password') {
        message = "Incorrect password. Note: passwords are case-sensitive.";
      } else if (error.code === 'auth/email-already-in-use') {
        message = "Account already exists. We've switched you to the Login tab.";
        setIsAuthSignUp(false); // Switch to login tab automatically
        // We keep the email so they just need to enter their password
      } else if (error.code === 'auth/operation-not-allowed') {
        message = "Email/Password sign-in is disabled in your Firebase console.";
      } else if (error.code === 'auth/invalid-email') {
        message = "The email address format is invalid.";
      } else if (error.code === 'auth/weak-password') {
        message = "Password should be at least 6 characters.";
      }
      
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const emailToUse = user?.email || authEmail;
    if (!emailToUse) return toast.error("Enter your email address first.");
    try {
      await sendPasswordResetEmail(auth, emailToUse);
      toast.success("Password reset email sent!", {
        description: "Check your inbox (and spam folder) for a link to reset your password."
      });
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        toast.error("No account exists with this email.");
      } else {
        toast.error("Failed to send reset email. Please try again later.");
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setProperties([]);
      setTrustee({ name: "", email: "", phoneNumber: "", contactDetail: "" });
      setIsTrusteeLocked(false);
      setMissedCheckins(0);
      setIsAccountEscalated(false);
      setIsTrusteeView(false);
      setView("dashboard");
      toast.success("Log out successful");
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success("Welcome to your Secured Registry");
    } catch (error: any) {
      console.error(error);
      toast.error("Google sign-in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Profile Management Logic
  useEffect(() => {
    if (view === "profile" && user && !profileData) {
      setProfileLoading(true);
      dbService.getUserRecord(user.uid).then(data => {
        if (data) setProfileData(data);
        else setProfileData({
          displayName: user.displayName || "",
          email: user.email || "",
          dateOfBirth: "",
          phoneNumber: "",
          location: ""
        });
        setProfileLoading(false);
      });
    }
  }, [view, user, profileData]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profileData) return;
    
    setIsSubmitting(true);
    try {
      const { displayName, dateOfBirth, phoneNumber, location } = profileData;
      await dbService.syncUserRecord(user.uid, {
        displayName,
        dateOfBirth,
        phoneNumber,
        location,
        updatedAt: new Date().toISOString()
      });
      
      if (displayName !== user.displayName) {
        await updateProfile(user, { displayName: displayName });
      }
      toast.success("Profile details updated secured");
    } catch (error) {
      toast.error("Failed to update profile details");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sync Properties from Firestore
  useEffect(() => {
    if (!user) return;
    const unsubscribe = dbService.listenToProperties(user.uid, (data) => {
      setProperties(data);
    });
    return () => unsubscribe();
  }, [user]);

  // Sync History from Firestore when modal is open
  useEffect(() => {
    if (!user || !viewingHistoryId) {
      setPropertyHistory([]);
      return;
    }
    const unsubscribe = dbService.listenToHistory(user.uid, viewingHistoryId, (data) => {
      setPropertyHistory(data);
    });
    return () => unsubscribe();
  }, [user, viewingHistoryId]);

  // Sync User Profile (Trustee and Beneficiaries)
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const data = await dbService.getUserRecord(user.uid);
      if (data) {
        setTrustee({ 
          name: data.trusteeName || "", 
          email: data.trusteeEmail || "",
          phoneNumber: data.trusteePhone || "",
          contactDetail: data.trusteeContact || "" 
        });
        setIsTrusteeLocked(!!data.isTrusteeLocked);
        if (data.beneficiaries) setBeneficiaries(data.beneficiaries);
        setMissedCheckins(data.missedCheckins || 0);
        setIsAccountEscalated(!!data.isAccountEscalated);
      }
    };
    fetchProfile();
  }, [user]);

  const handleTransferCredentials = async () => {
    if (!trustee.email) {
      toast.error("Trustee email not configured. Cannot transfer credentials.");
      return;
    }
    
    // Open verification dialog
    setTransferPassword("");
    setIsTransferConfirmOpen(true);
  };

  const confirmTransferAndVerify = async () => {
    if (!user || !user.email) return;
    if (!transferPassword) return toast.error("Password is required");

    setIsVerifyingPassword(true);
    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email, transferPassword);
      await reauthenticateWithCredential(user, credential);
      
      setIsTransferConfirmOpen(false);
      setIsSubmitting(true);
      
      // Simulate API call to send email with encrypted keys/access
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Credentials securely transferred to ${trustee.email}`, {
        description: "Trustee has been granted emergency access to this registry."
      });
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/wrong-password') {
        toast.error("Incorrect password. Verification failed.");
      } else {
        toast.error("Verification failed: " + error.message);
      }
    } finally {
      setIsVerifyingPassword(false);
      setIsSubmitting(false);
    }
  };

  const syncTrusteeToCloud = async (lockedStatus?: boolean) => {
    if (!user) return;
    await dbService.syncUserRecord(user.uid, {
      trusteeName: trustee.name,
      trusteeEmail: trustee.email,
      trusteePhone: trustee.phoneNumber,
      trusteeContact: trustee.contactDetail,
      isTrusteeLocked: lockedStatus !== undefined ? lockedStatus : isTrusteeLocked,
      beneficiaries: beneficiaries,
      missedCheckins,
      isAccountEscalated
    });
  };

  const handleEditProperty = (id: string) => {
    const p = properties.find(entry => entry.id === id);
    if (!p) return;
    setEditingId(id);
    setNewProperty({
      name: p.name,
      description: p.description,
      category: p.category,
      status: p.status,
      priority: p.priority,
      value: p.value,
      currency: p.currency,
      notes: p.notes,
      dueDate: p.dueDate,
    });
    setIsAddModalOpen(true);
  };

  const handleSaveBeneficiary = async () => {
    if (!newBeneficiary.name || !newBeneficiary.allocation) return toast.error("Name and allocation are required");

    // Basic Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (newBeneficiary.email && !emailRegex.test(newBeneficiary.email)) {
      return toast.error("Please enter a valid email address");
    }

    const phoneRegex = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
    if (newBeneficiary.phoneNumber && !phoneRegex.test(newBeneficiary.phoneNumber.replace(/\s/g, ""))) {
      return toast.error("Please enter a valid phone number");
    }

    if (editingBeneficiaryId) {
      const confirmed = window.confirm("Are you sure you want to update this beneficiary's details?");
      if (!confirmed) return;
    }
    
    let updated;
    if (editingBeneficiaryId) {
      updated = beneficiaries.map(b => b.id === editingBeneficiaryId ? { ...b, ...newBeneficiary } as Beneficiary : b);
    } else {
      updated = [...beneficiaries, { ...newBeneficiary, id: crypto.randomUUID() } as Beneficiary];
    }
    
    setBeneficiaries(updated);
    if (user) {
      await dbService.syncUserRecord(user.uid, { beneficiaries: updated });
    }
    setIsBeneficiaryModalOpen(false);
    setEditingBeneficiaryId(null);
    setNewBeneficiary({ name: "", relationship: "", allocation: "", email: "", phoneNumber: "", contact: "" });
    toast.success(editingBeneficiaryId ? "Beneficiary details updated" : "Beneficiary successfully added");
  };

  const handleDeleteBeneficiary = async (id: string) => {
    const updated = beneficiaries.filter(b => b.id !== id);
    setBeneficiaries(updated);
    if (user) {
      await dbService.syncUserRecord(user.uid, { beneficiaries: updated });
    }
    toast.success("Beneficiary removed from Wasiyyah");
  };

  // CSS Injection for Trustee Read-Only Mode
  useEffect(() => {
    const styleId = "trustee-view-style";
    let styleElement = document.getElementById(styleId);
    
    if (isTrusteeView) {
      if (!styleElement) {
        styleElement = document.createElement("style");
        styleElement.id = styleId;
        styleElement.innerHTML = `
          .trustee-hidden { display: none !important; }
          /* Targets buttons that modify state */
          [title="Edit Record"], 
          [title="Delete Record"],
          [title="Clear"],
          .modifier-action { display: none !important; }
        `;
        document.head.appendChild(styleElement);
      }
    } else {
      if (styleElement) {
        styleElement.remove();
      }
    }
  }, [isTrusteeView]);
  useEffect(() => {
    const checkNotification = () => {
      if (isTrusteeView) return;
      const hour = new Date().getHours();
      const isPostMaghrib = hour >= 18 && hour <= 21;
      const lastNotify = localStorage.getItem('last_possession_reminder');
      const lastTimestamp = lastNotify ? parseInt(lastNotify) : 0;
      const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;
      
      if (isPostMaghrib && (Date.now() - lastTimestamp > twoDaysInMs)) {
        // If they missed previous ones, show escalation warning
        const currentMissed = parseInt(localStorage.getItem('missed_checkins') || "0");
        
        if (currentMissed >= 3) {
           toast.error("EMERGENCY ESCALATION ACTIVE", {
             description: "You have missed 3 check-ins. Your trustee is being notified to check up on you.",
             duration: Infinity
           });
           setIsAccountEscalated(true);
           if (user) {
             dbService.syncUserRecord(user.uid, { isAccountEscalated: true, missedCheckins: currentMissed });
           }
        } else {
          toast.info("Daily Activity Check-in", {
            description: `Please confirm you are active to avoid escalation (Missed: ${currentMissed}/3).`,
            duration: 15000,
            action: { 
              label: "I am Well", 
              onClick: () => {
                localStorage.setItem('last_possession_reminder', Date.now().toString());
                localStorage.setItem('missed_checkins', "0");
                setMissedCheckins(0);
                if (user) dbService.syncUserRecord(user.uid, { missedCheckins: 0, isAccountEscalated: false });
                toast.success("Identity verified. Peace of mind restored.");
              }
            }
          });
          
          // Increment missed count if ignored for 24 hours (this part is simplified for demo)
          const newMissed = currentMissed + 1;
          localStorage.setItem('missed_checkins', newMissed.toString());
          setMissedCheckins(newMissed);
        }
        localStorage.setItem('last_possession_reminder', Date.now().toString());
      }
    };
    checkNotification();

    // Upcoming Debt Notifications
    const checkDebtDeadlines = () => {
      const now = new Date();
      const oneWeekInMs = 7 * 24 * 60 * 60 * 1000;
      
      properties.forEach(p => {
        if (p.category === PropertyCategory.DEBTS_AND_LIABILITIES && p.dueDate) {
          const dueDate = new Date(p.dueDate);
          const diff = dueDate.getTime() - now.getTime();
          
          if (diff > 0 && diff < oneWeekInMs) {
            toast.warning(`Debt Reminder: ${p.name}`, {
              description: `Due in ${Math.ceil(diff / (24 * 60 * 60 * 1000))} days (${new Date(p.dueDate).toLocaleDateString()}).`,
              action: { label: "View Debts", onClick: () => setView("debts") }
            });
          } else if (diff < 0) {
            toast.error(`Overdue Debt: ${p.name}`, {
              description: `Was due on ${new Date(p.dueDate).toLocaleDateString()}. Payment is critically outstanding.`,
              action: { label: "View Debts", onClick: () => setView("debts") }
            });
          }
        }
      });
    };

    if (properties.length > 0) {
      checkDebtDeadlines();
    }
  }, [properties]);

  // Load from local storage (for guests)
  useEffect(() => {
    if (user) return; // Use Firebase if logged in
    const saved = localStorage.getItem('wasiyyah_properties');
    const savedTrustee = localStorage.getItem('wasiyyah_trustee');
    const savedTrusteeLocked = localStorage.getItem('wasiyyah_trustee_locked');
    if (saved) {
      try { setProperties(JSON.parse(saved)); } catch (e) { console.error("Parse error"); }
    }
    if (savedTrustee) {
      try { setTrustee(JSON.parse(savedTrustee)); } catch (e) { console.error("Trustee parse error"); }
    }
    if (savedTrusteeLocked) {
      setIsTrusteeLocked(JSON.parse(savedTrusteeLocked));
    }
  }, [user]);

  // Save to local storage (for guests)
  useEffect(() => {
    if (user) return;
    localStorage.setItem('wasiyyah_properties', JSON.stringify(properties));
    localStorage.setItem('wasiyyah_trustee', JSON.stringify(trustee));
    localStorage.setItem('wasiyyah_trustee_locked', JSON.stringify(isTrusteeLocked));
  }, [properties, trustee, isTrusteeLocked, user]);

  const stats = useMemo(() => {
    const totalCount = properties.length;
    const inCustodyValue = properties
      .filter(p => p.status === OwnershipStatus.IN_CUSTODY)
      .reduce((acc, p) => acc + (p.value || 0), 0);
    const leasedCount = properties.filter(p => p.status === OwnershipStatus.LEASED_OUT).length;
    const amanahCount = properties.filter(p => p.status === OwnershipStatus.TEMPORARY_HOLD).length;
    const totalDebt = properties
      .filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES)
      .reduce((acc, p) => acc + (p.value || 0), 0);
    return { totalCount, inCustodyValue, leasedCount, amanahCount, totalDebt };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return properties.filter(p => {
      const searchableText = `${p.name} ${p.description} ${p.notes} ${p.category} ${p.status}`.toLowerCase();
      const matchesSearch = query === "" || searchableText.includes(query);
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [properties, searchQuery, statusFilter, categoryFilter]);

  const handleAddProperty = async () => {
    if (!newProperty.name) return toast.error("Name is required");

    if (user) {
      // Firebase sync
      if (editingId) {
        const p = properties.find(entry => entry.id === editingId);
        if (!p) return;
        
        const historyLogs: Omit<HistoryLog, 'id' | 'timestamp'>[] = [];
        const updates: Partial<PropertyEntry> = {
          name: newProperty.name,
          description: newProperty.description || "",
          category: newProperty.category as PropertyCategory,
          status: newProperty.status as OwnershipStatus,
          priority: newProperty.priority as Priority,
          value: newProperty.value || 0,
          currency: newProperty.currency || "USD",
          notes: newProperty.notes || "",
          dueDate: newProperty.dueDate || "",
        };

        if (p.name !== newProperty.name) historyLogs.push({ field: "name", oldValue: p.name, newValue: newProperty.name! });
        if (p.description !== newProperty.description) historyLogs.push({ field: "description", oldValue: p.description, newValue: newProperty.description || "" });
        if (p.category !== newProperty.category) historyLogs.push({ field: "category", oldValue: p.category, newValue: newProperty.category as string });
        if (p.status !== newProperty.status) historyLogs.push({ field: "status", oldValue: p.status, newValue: newProperty.status as string });
        if (p.priority !== newProperty.priority) historyLogs.push({ field: "priority", oldValue: p.priority || Priority.MEDIUM, newValue: newProperty.priority as string });
        if (p.value !== newProperty.value) historyLogs.push({ field: "value", oldValue: p.value || 0, newValue: newProperty.value || 0 });
        if (p.dueDate !== newProperty.dueDate) historyLogs.push({ field: "dueDate", oldValue: p.dueDate || "N/A", newValue: newProperty.dueDate || "N/A" });

        await dbService.updateProperty(user.uid, editingId, updates, historyLogs);
        toast.success("Entry updated on cloud");
      } else {
        await dbService.addProperty(user.uid, {
          ownerId: user.uid,
          name: newProperty.name!,
          description: newProperty.description || "",
          category: newProperty.category as PropertyCategory,
          status: newProperty.status as OwnershipStatus,
          priority: newProperty.priority as Priority,
          value: newProperty.value || 0,
          currency: newProperty.currency || "USD",
          notes: newProperty.notes || "",
          dueDate: newProperty.dueDate || "",
          dateAdded: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        toast.success("Entry secured in your registry");
      }
    } else {
      // Local storage fallback
      if (editingId) {
        setProperties(prev => prev.map(p => {
          if (p.id === editingId) {
            const history: HistoryLog[] = [...(p.history || [])];
            const now = new Date().toISOString();
            if (p.name !== newProperty.name) history.push({ id: crypto.randomUUID(), field: "name", oldValue: p.name, newValue: newProperty.name!, timestamp: now });
            if (p.description !== newProperty.description) history.push({ id: crypto.randomUUID(), field: "description", oldValue: p.description, newValue: newProperty.description || "", timestamp: now });
            if (p.category !== newProperty.category) history.push({ id: crypto.randomUUID(), field: "category", oldValue: p.category, newValue: newProperty.category as PropertyCategory, timestamp: now });
            if (p.status !== newProperty.status) history.push({ id: crypto.randomUUID(), field: "status", oldValue: p.status, newValue: newProperty.status as OwnershipStatus, timestamp: now });
            if (p.priority !== newProperty.priority) history.push({ id: crypto.randomUUID(), field: "priority", oldValue: p.priority || Priority.MEDIUM, newValue: newProperty.priority as Priority, timestamp: now });
            if (p.value !== newProperty.value) history.push({ id: crypto.randomUUID(), field: "value", oldValue: p.value || 0, newValue: newProperty.value || 0, timestamp: now });
            if (p.dueDate !== newProperty.dueDate) history.push({ id: crypto.randomUUID(), field: "dueDate", oldValue: p.dueDate || "N/A", newValue: (newProperty.dueDate || "N/A") as any, timestamp: now });

            return {
              ...p,
              name: newProperty.name!,
              description: newProperty.description || "",
              category: newProperty.category as PropertyCategory,
              status: newProperty.status as OwnershipStatus,
              priority: newProperty.priority as Priority,
              value: newProperty.value || 0,
              currency: newProperty.currency || "USD",
              notes: newProperty.notes || "",
              dueDate: newProperty.dueDate || "",
              updatedAt: now,
              history
            };
          }
          return p;
        }));
        toast.success("Local entry updated");
      } else {
        const entry: PropertyEntry = {
          id: crypto.randomUUID(),
          ownerId: "guest",
          name: newProperty.name!,
          description: newProperty.description || "",
          category: newProperty.category as PropertyCategory,
          status: newProperty.status as OwnershipStatus,
          priority: newProperty.priority as Priority,
          value: newProperty.value || 0,
          currency: newProperty.currency || "USD",
          dueDate: newProperty.dueDate || "",
          dateAdded: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          notes: newProperty.notes || "",
          history: []
        };
        setProperties(prev => [entry, ...prev]);
        toast.success("Entry added to local inventory");
      }
    }

    setIsAddModalOpen(false);
    setEditingId(null);
    setNewProperty({ name: "", description: "", category: PropertyCategory.REAL_ESTATE, status: OwnershipStatus.IN_CUSTODY, value: 0, currency: "USD", notes: "" });
  };

  const confirmDeleteProperty = async () => {
    if (propertyToDeleteId) {
      if (user) {
        await dbService.deleteProperty(user.uid, propertyToDeleteId);
      } else {
        setProperties(prev => prev.filter(p => p.id !== propertyToDeleteId));
      }
      toast.success("Entry removed permanently");
      setPropertyToDeleteId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f5f5f0] flex items-center justify-center">
       <div className="flex flex-col items-center gap-4">
         <motion.div 
           animate={{ 
             scale: [1, 1.1, 1],
             opacity: [0.5, 1, 0.5]
           }} 
           transition={{ repeat: Infinity, duration: 2 }}
         >
           <ShieldCheck size={60} className="text-[#5A5A40]" />
         </motion.div>
         <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#5A5A40]/40 animate-pulse">Initializing Secure Vault</p>
       </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f5f5f0] flex items-center justify-center p-6">
        <Card className="max-w-md w-full rounded-[3rem] border-[#e5e5d0] p-8 md:p-10 space-y-6 bg-white shadow-xl overflow-hidden relative">
           <div className="absolute top-0 left-0 w-full h-1 bg-[#5A5A40]" />
           
           <div className="space-y-4">
             <div className="w-16 h-16 bg-[#5A5A40]/10 rounded-2xl flex items-center justify-center text-[#5A5A40] mx-auto">
               <ShieldCheck size={32} />
             </div>
             <div className="space-y-1 text-center">
               <h1 className="font-heading text-3xl font-medium tracking-tight">My Possessions</h1>
               <p className="text-[#5A5A40]/60 text-xs italic">Secure your legacy with faith & precision.</p>
             </div>
           </div>

           <div className="flex bg-[#f5f5f0] p-1 rounded-2xl">
             <button 
              onClick={() => setIsAuthSignUp(false)}
              className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-xl transition-all ${!isAuthSignUp ? 'bg-white shadow-sm text-[#5A5A40]' : 'text-gray-400'}`}
             >
               Login
             </button>
             <button 
              onClick={() => setIsAuthSignUp(true)}
              className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-xl transition-all ${isAuthSignUp ? 'bg-white shadow-sm text-[#5A5A40]' : 'text-gray-400'}`}
             >
               Sign Up
             </button>
           </div>

           <form onSubmit={handleEmailAuth} className="space-y-3">
             {isAuthSignUp && (
               <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                 <div className="space-y-1">
                   <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Full Name</label>
                   <div className="relative">
                     <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                     <Input 
                      placeholder="Abdullah Ahmad" 
                      value={authDisplayName}
                      onChange={(e) => setAuthDisplayName(e.target.value)}
                      className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                     />
                   </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-3">
                   <div className="space-y-1">
                     <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Date of Birth</label>
                     <div className="relative">
                       <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                       <Input 
                        type="date"
                        value={authDob}
                        onChange={(e) => setAuthDob(e.target.value)}
                        className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                       />
                     </div>
                   </div>
                   <div className="space-y-1">
                     <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Phone Number</label>
                     <div className="relative">
                       <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                       <Input 
                        placeholder="+234..." 
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                       />
                     </div>
                   </div>
                 </div>

                 <div className="space-y-1">
                   <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Location</label>
                   <div className="relative">
                     <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                     <Input 
                      placeholder="Lagos, Nigeria" 
                      value={authLocation}
                      onChange={(e) => setAuthLocation(e.target.value)}
                      className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                     />
                   </div>
                 </div>
               </motion.div>
             )}

             <div className="space-y-1">
               <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Email Address</label>
               <div className="relative">
                 <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                 <Input 
                  type="email"
                  placeholder="name@example.com" 
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                 />
               </div>
             </div>
             
             <div className="space-y-1">
               <div className="flex justify-between items-center px-2">
                 <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest">Password</label>
                 {!isAuthSignUp && (
                   <button 
                    type="button" 
                    onClick={handleForgotPassword}
                    className="text-[10px] font-bold text-[#5A5A40] opacity-60 hover:opacity-100 transition-opacity"
                   >
                     Forgot?
                   </button>
                 )}
               </div>
               <div className="relative">
                 <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                 <Input 
                  type="password"
                  placeholder="••••••••" 
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0] text-sm" 
                 />
               </div>
             </div>
             
             <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#5A5A40] h-12 text-sm font-medium shadow-md hover:shadow-[#5A5A40]/10 mt-4 disabled:opacity-50"
             >
               {isSubmitting ? (
                 <span className="flex items-center gap-2">
                   <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                     <ShieldCheck size={16} />
                   </motion.div>
                   Verifying...
                 </span>
               ) : (
                 isAuthSignUp ? "Create My Registry" : "Sign In to Registry"
               )}
             </Button>
           </form>

           <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#f0f0e0]" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
                <span className="bg-white px-4 text-gray-400">Or continue with</span>
              </div>
            </div>

            <Button 
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full rounded-xl border-[#e5e5d0] bg-white h-12 text-sm font-medium hover:bg-[#f5f5f0] flex items-center justify-center gap-3 transition-all"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span>Continue with Google</span>
            </Button>

           <div className="pt-6 border-t border-[#f0f0e0]">
             <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest text-center mb-3">Amanat Management System</p>
             <p className="text-[10px] text-[#5A5A40]/40 leading-relaxed italic text-center max-w-[280px] mx-auto">
               "Keep your last will and testament written and kept with you."
             </p>
           </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f0] text-[#1a1a1a] font-sans selection:bg-[#5A5A40]/30 pb-20 md:pb-0">
      <Toaster position="top-right" />
      
      {/* Sidebar Navigation */}
      <div className="fixed bottom-0 left-0 w-full md:left-0 md:top-0 md:h-full md:w-64 bg-white border-t md:border-t-0 md:border-r border-[#e5e5d0] z-20 flex md:flex-col">
        <div className="hidden md:flex px-8 py-10 items-center gap-3">
          <div className="w-10 h-10 bg-[#5A5A40] rounded-xl flex items-center justify-center text-white shrink-0 rotate-3 transition-transform">
            <Scale size={20} />
          </div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-[#5A5A40]">My Possessions</h1>
        </div>

        <nav className="flex-1 flex md:flex-col items-center justify-around md:justify-start px-3 py-2 md:py-0 md:space-y-1 w-full">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active={view === "dashboard"} onClick={() => setView("dashboard")} />
          <NavItem icon={<List size={20} />} label="Inventory" active={view === "list"} onClick={() => setView("list")} />
          <NavItem icon={<AlertTriangle size={20} />} label="Debts" active={view === "debts"} onClick={() => setView("debts")} />
          {!isTrusteeView && <NavItem icon={<ShieldCheck size={20} />} label="Wasiyyah" active={view === "wasiyyah"} onClick={() => setView("wasiyyah")} />}
          <NavItem icon={<History size={20} />} label="Records" active={view === "records"} onClick={() => setView("records")} />
          <NavItem icon={<UserCheck size={20} />} label="Profile" active={view === "profile"} onClick={() => setView("profile")} />
          {profileData?.subscriptionStatus !== 'premium' && (
            <NavItem 
              icon={<Star size={20} className="text-amber-500" />} 
              label="Upgrade" 
              active={view === "pricing"} 
              onClick={() => setView("pricing")} 
              className="mt-4 border border-amber-500/20 bg-amber-50/50"
            />
          )}
          {isAccountEscalated && !isTrusteeView && (
            <div className="hidden md:flex p-4 mt-2">
              <Button 
                variant="destructive" 
                className="w-full text-[10px] uppercase font-bold tracking-widest rounded-xl"
                onClick={() => {
                  setIsTrusteeView(true);
                  setView("dashboard");
                  toast.info("Entering Read-Only Trustee View");
                }}
              >
                Enter Trustee Mode
              </Button>
            </div>
          )}
          {isTrusteeView && (
            <div className="hidden md:flex p-4 mt-2">
              <Button 
                variant="outline" 
                className="w-full text-[10px] uppercase font-bold tracking-widest rounded-xl border-[#5A5A40]/30"
                onClick={() => {
                  setIsTrusteeView(false);
                  toast.success("Returned to Owner Mode");
                }}
              >
                Exit Trustee Mode
              </Button>
            </div>
          )}
        </nav>

        <div className="hidden md:flex flex-col p-4 mt-auto space-y-4">
          {user && (
             <div 
              className="p-4 bg-[#fdfdfb] rounded-2xl border border-[#e5e5d0] flex items-center gap-3 cursor-pointer hover:bg-[#5A5A40]/5 transition-colors"
              onClick={() => setView("profile")}
             >
               <div className="w-10 h-10 rounded-full bg-[#5A5A40] flex items-center justify-center text-white text-sm overflow-hidden shrink-0">
                 {user.photoURL ? <img src={user.photoURL} alt="profile" referrerPolicy="no-referrer" /> : user.displayName?.[0]}
               </div>
               <div className="flex-1 overflow-hidden">
                 <p className="text-xs font-bold text-[#5A5A40] truncate uppercase tracking-tight">{user.displayName}</p>
                 <button onClick={handleLogout} className="text-[10px] text-red-500 hover:underline font-bold uppercase tracking-widest mt-0.5">Sign Out & Lock Registry</button>
               </div>
             </div>
           )}
          <div className="p-5 bg-[#fdfdfb] rounded-2xl border border-[#e5e5d0] text-xs leading-relaxed text-[#5A5A40]/70 italic relative overflow-hidden">
             <div className="absolute top-0 right-0 p-1 opacity-10"><ShieldCheck size={40} /></div>
            "It is not right for a Muslim who has something to bequeath to stay two nights without having his will written."
            <div className="mt-3 font-semibold not-italic">— Sahih al-Bukhari</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="md:ml-64 min-h-screen">
        <div className="max-w-6xl mx-auto p-4 sm:p-8 md:p-12">
          
          {/* Mobile Header */}
          <div className="flex md:hidden items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-[#5A5A40] rounded-lg flex items-center justify-center text-white shrink-0 rotate-3">
                <Scale size={16} />
              </div>
              <h1 className="font-heading text-xl font-semibold text-[#5A5A40]">Registry</h1>
            </div>
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#5A5A40]/10 flex items-center justify-center text-[#5A5A40] overflow-hidden">
                  {user.photoURL ? <img src={user.photoURL} alt="p" referrerPolicy="no-referrer" className="w-full h-full object-cover" /> : user.displayName?.[0]}
                </div>
                <button onClick={handleLogout} className="p-2 text-red-500"><LogOut size={18} /></button>
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {view === "dashboard" && (
              <motion.div key="db" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-10">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h2 className="font-heading text-4xl md:text-5xl font-medium tracking-tight mb-2">
                      {isTrusteeView ? "Estate Review" : "Possessions"}
                    </h2>
                    <p className="text-[#5A5A40]/60 text-lg">
                      {isTrusteeView ? `Reviewing records for ${user?.displayName}` : "Manage custodianship and fulfillment of duties."}
                    </p>
                  </div>
                  {!isTrusteeView && (
                    <Button onClick={() => {
                      setEditingId(null);
                      setNewProperty({ name: "", description: "", category: PropertyCategory.REAL_ESTATE, status: OwnershipStatus.IN_CUSTODY, value: 0, currency: "USD", notes: "" });
                      setIsAddModalOpen(true);
                    }} className="bg-[#5A5A40] h-14 rounded-full px-8 gap-2 group shadow-xl">
                      <Plus className="group-hover:rotate-90 transition-transform" />
                      <span>Add Record</span>
                    </Button>
                  )}
                </header>

                <div className="p-8 rounded-[2rem] bg-gradient-to-br from-[#5A5A40] to-[#4a4a35] text-white relative overflow-hidden">
                  <div className="relative z-10 space-y-2">
                    <h3 className="text-2xl md:text-3xl font-heading font-medium">Assalamu alaikum, {user?.displayName?.split(' ')[0]}</h3>
                    <p className="text-white/80 max-w-2xl text-base md:text-lg">
                      Clearly distinguish what is yours, what is held as trust, and what you owe to others. May this ensure righteousness for those you leave behind.
                    </p>
                  </div>
                  <ShieldCheck size={120} className="absolute -bottom-4 -right-4 opacity-10 rotate-12" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                  <StatCard label="Total Records" value={stats.totalCount.toString()} subValue="Inventory items" icon={<List className="text-[#5A5A40]" />} />
                  <StatCard 
                    label="Active Liabilities" 
                    value={stats.totalDebt.toLocaleString()} 
                    subValue="Debts to fulfill" 
                    icon={<AlertTriangle className="text-red-500" />} 
                    onClick={() => setView("debts")}
                    cursor="pointer"
                  />
                  <StatCard label="Leased Out" value={stats.leasedCount.toString()} subValue="Items with others" icon={<Globe className="text-blue-600" />} />
                  <StatCard label="Amanat" value={stats.amanahCount.toString()} subValue="Trusts strictly" icon={<Handshake className="text-orange-600" />} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <Card className="lg:col-span-2 rounded-[2rem] border-[#e5e5d0] bg-white shadow-sm overflow-hidden">
                    <CardHeader className="p-8 pb-4">
                      <CardTitle className="font-heading text-3xl">Asset Distribution</CardTitle>
                      <CardDescription>Quick view of your recorded inventory by category.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 pt-4">
                       <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-4">
                          {Object.values(PropertyCategory).map(cat => {
                            const count = properties.filter(p => p.category === cat).length;
                            const Icon = CATEGORY_ICONS[cat];
                            return (
                              <div 
                                key={cat} 
                                onClick={() => { setCategoryFilter(cat); setView("list"); }} 
                                className="p-5 rounded-3xl bg-[#fdfdfb] border border-[#f0f0e0] flex items-center gap-4 cursor-pointer hover:border-[#5A5A40]/30 transition-all hover:-translate-y-1"
                              >
                                <div className="w-12 h-12 rounded-2xl bg-[#5A5A40]/5 flex items-center justify-center text-[#5A5A40]"><Icon size={20} /></div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#5A5A40]/60 font-bold">{cat}</p>
                                  <p className="font-medium text-lg">{count} Items</p>
                                </div>
                              </div>
                            );
                          })}
                       </div>
                    </CardContent>
                  </Card>
                  <div className="space-y-6">
                    <Card className="p-8 rounded-[2rem] bg-white border border-[#e5e5d0] space-y-4 shadow-sm">
                       <h3 className="font-heading text-2xl">Legacy Support</h3>
                       <p className="text-sm text-[#5A5A40]/60">Document your possessions meticulously for your executors to ensure a fair distribution.</p>
                    </Card>
                    <div className="p-8 rounded-[2rem] bg-amber-50 border border-amber-100 flex gap-4 items-center">
                       <AlertTriangle className="text-amber-600 shrink-0" size={24} />
                       <p className="text-xs text-amber-800 leading-relaxed font-medium">Verify that all "Amanah" or "Borrowed" items have clear instructions in the notes.</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {view === "list" && (
              <motion.div key="list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h2 className="font-heading text-4xl font-medium mb-2">Inventory List</h2>
                    <p className="text-[#5A5A40]/60">{isTrusteeView ? "Reviewing belongings." : "Search and filter your recorded belongings."}</p>
                  </div>
                  {!isTrusteeView && (
                    <Button onClick={() => {
                      setEditingId(null);
                      setNewProperty({ name: "", description: "", category: PropertyCategory.REAL_ESTATE, status: OwnershipStatus.IN_CUSTODY, value: 0, currency: "USD", notes: "" });
                      setIsAddModalOpen(true);
                    }} className="bg-[#5A5A40] h-12 rounded-full px-6 gap-2 group shadow-md shrink-0">
                      <Plus size={20} />
                      <span>Add Item</span>
                    </Button>
                  )}
                </header>

                <div className="flex flex-col lg:flex-row gap-4 p-4 bg-white/50 border border-[#e5e5d0] rounded-3xl backdrop-blur-sm">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/30" />
                    <Input placeholder="Search records..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-12 h-14 rounded-2xl border-transparent bg-white shadow-sm" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                      <SelectTrigger className="w-[200px] h-14 rounded-2xl bg-white shadow-sm"><SelectValue placeholder="Ownership" /></SelectTrigger>
                      <SelectContent className="rounded-xl"><SelectItem value="all">Every Ownership</SelectItem>{Object.values(OwnershipStatus).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as any)}>
                      <SelectTrigger className="w-[200px] h-14 rounded-2xl bg-white shadow-sm"><SelectValue placeholder="Category" /></SelectTrigger>
                      <SelectContent className="rounded-xl"><SelectItem value="all">Every Category</SelectItem>{Object.values(PropertyCategory).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <Card className="rounded-[2.5rem] border-[#e5e5d0] overflow-hidden bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-[#fcfcf9]">
                        <TableRow className="h-16">
                          <TableHead className="pl-8 font-bold text-[10px] tracking-widest uppercase">Property Detail</TableHead>
                          <TableHead className="font-bold text-[10px] tracking-widest uppercase text-center">Classification</TableHead>
                          <TableHead className="text-right pr-8 font-bold text-[10px] tracking-widest uppercase">Value & Management</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredProperties.length > 0 ? (
                          filteredProperties.map(p => (
                            <TableRow key={p.id} className="group h-24 border-[#f0f0e0] hover:bg-[#5A5A40]/[0.02] transition-colors">
                              <TableCell className="pl-8 py-4">
                                <div className="space-y-1">
                                  <p className="font-medium text-lg leading-tight">{p.name}</p>
                                  <p className="text-xs text-muted-foreground line-clamp-1">{p.description || "No detail added."}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col items-center gap-1.5">
                                  <Badge variant="ghost" className="bg-[#5A5A40]/5 text-[#5A5A40]/70 text-[10px]">{p.category}</Badge>
                                  <Badge className={`rounded-full px-4 border text-[10px] ${getStatusStyle(p.status)}`}>{p.status}</Badge>
                                </div>
                              </TableCell>
                              <TableCell className="text-right pr-8">
                                <div className="flex items-center justify-end gap-2 md:gap-5">
                                  <div className="text-right hidden sm:block">
                                    <p className="font-mono font-medium text-lg">{p.value?.toLocaleString()}</p>
                                    <p className="text-[10px] font-bold text-muted-foreground tracking-tighter uppercase">{p.currency}</p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button 
                                      onClick={() => setViewingDetailId(p.id)} 
                                      variant="ghost" 
                                      size="icon" 
                                      className="rounded-full text-[#5A5A40] hover:bg-[#5A5A40]/5 md:opacity-0 group-hover:opacity-100 transition-all"
                                      title="View Details"
                                    >
                                      <Eye size={18} />
                                    </Button>
                                    <Button 
                                      onClick={() => setViewingHistoryId(p.id)} 
                                      variant="ghost" 
                                      size="icon" 
                                      className="rounded-full text-[#5A5A40] hover:bg-[#5A5A40]/5 md:opacity-0 group-hover:opacity-100 transition-all"
                                      title="View Log History"
                                    >
                                      <History size={18} />
                                    </Button>
                                    <Button 
                                      onClick={() => {
                                        setEditingId(p.id);
                                        setNewProperty({
                                          name: p.name,
                                          description: p.description,
                                          category: p.category,
                                          status: p.status,
                                          value: p.value,
                                          currency: p.currency,
                                          notes: p.notes,
                                        });
                                        setIsAddModalOpen(true);
                                      }} 
                                      variant="ghost" 
                                      size="icon" 
                                      className="rounded-full text-[#5A5A40] hover:bg-[#5A5A40]/5 md:opacity-0 group-hover:opacity-100 transition-all"
                                      title="Edit Record"
                                    >
                                      <Pencil size={18} />
                                    </Button>
                                    <Button onClick={() => setPropertyToDeleteId(p.id)} variant="ghost" size="icon" className="rounded-full text-red-500 hover:bg-red-50 md:opacity-0 group-hover:opacity-100 transition-all" title="Delete Record">
                                      <Trash2 size={18} />
                                    </Button>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={3} className="h-64 text-center">
                              <div className="flex flex-col items-center justify-center space-y-4 opacity-40">
                                <Search size={48} />
                                <p className="text-lg font-medium">No results found</p>
                                <p className="max-w-[200px] mx-auto text-sm">Try adjusting your filters or search query to find what you're looking for.</p>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              </motion.div>
            )}

            {view === "debts" && (
              <motion.div key="debts" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="space-y-8">
                 <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h2 className="font-heading text-4xl font-medium mb-2">Debts & Liabilities</h2>
                    <p className="text-[#5A5A40]/60">Fulfilling debts is an primary obligation in inheritance.</p>
                  </div>
                  {!isTrusteeView && (
                    <Button onClick={() => {
                      setEditingId(null);
                      setNewProperty({ 
                        name: "", 
                        description: "", 
                        category: PropertyCategory.DEBTS_AND_LIABILITIES, 
                        status: OwnershipStatus.BORROWED_OR_RENTED, 
                        value: 0, 
                        currency: "USD", 
                        notes: "" 
                      });
                      setIsAddModalOpen(true);
                    }} className="bg-red-500 hover:bg-red-600 text-white h-12 rounded-full px-6 gap-2 group shadow-md shrink-0">
                      <AlertTriangle size={20} />
                      <span>Record New Debt</span>
                    </Button>
                  )}
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <Card className="md:col-span-2 rounded-[2rem] border-red-100 bg-red-50/20 p-8 flex flex-col gap-4">
                      <div className="flex items-center gap-4 text-red-700">
                        <Scale size={24} />
                        <h3 className="font-heading text-xl font-medium">Debt Summary</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-8 mt-4">
                         <div>
                            <p className="text-[10px] uppercase font-bold text-red-400 tracking-widest mb-1">Total Outstanding</p>
                            <p className="text-4xl font-mono text-red-600">{stats.totalDebt.toLocaleString()} <span className="text-sm">USD</span></p>
                         </div>
                         <div>
                            <p className="text-[10px] uppercase font-bold text-red-400 tracking-widest mb-1">Debt Records</p>
                            <p className="text-4xl font-mono text-red-600">{properties.filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES).length}</p>
                         </div>
                      </div>
                   </Card>
                   <Card className="rounded-[2rem] border-[#e5e5d0] bg-white p-8 flex flex-col justify-center text-center space-y-3">
                      <p className="text-xs text-[#5A5A40]/60 leading-relaxed italic">
                        "The soul of a believer is attached to his debt until it is paid off on his behalf."
                      </p>
                      <p className="text-[10px] font-bold text-[#5A5A40]/40 tracking-widest">— Sunan al-Tirmidhi</p>
                   </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {properties.filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES).length > 0 ? (
                     properties
                       .filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES)
                       .sort((a, b) => {
                         const priorityMap = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
                         return (priorityMap[b.priority || Priority.LOW] || 0) - (priorityMap[a.priority || Priority.LOW] || 0);
                       })
                       .map(debt => (
                        <Card key={debt.id} className="rounded-3xl border-[#f0f0e0] bg-white p-6 hover:shadow-lg transition-all group overflow-hidden relative">
                           <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
                             <AlertTriangle size={80} />
                           </div>
                           <div className="flex justify-between items-start gap-4 mb-4">
                              <div>
                                 <h4 className="font-heading text-xl font-medium">{debt.name}</h4>
                                 <div className="flex gap-2 mt-1">
                                   <Badge className="bg-red-50 text-red-600 border-red-100 text-[10px]">{debt.status}</Badge>
                                   {debt.priority && (
                                     <Badge className={`text-[10px] border ${getPriorityStyle(debt.priority)}`}>
                                       {debt.priority} Priority
                                     </Badge>
                                   )}
                                 </div>
                              </div>
                              <div className="text-right">
                                 <p className="text-2xl font-mono font-medium text-red-600">{debt.value?.toLocaleString()} {debt.currency}</p>
                                 <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Added {new Date(debt.dateAdded).toLocaleDateString()}</p>
                                 {debt.dueDate && (
                                   <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${new Date(debt.dueDate) < new Date() ? 'text-red-500' : 'text-amber-600'}`}>
                                     Due: {new Date(debt.dueDate).toLocaleDateString()}
                                   </p>
                                 )}
                              </div>
                           </div>
                           <p className="text-sm text-[#5A5A40]/70 line-clamp-2 mb-6 h-10">{debt.description || "No specific details."}</p>
                           <div className="flex items-center justify-between pt-4 border-t border-[#f0f0e0]">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setViewingDetailId(debt.id)}
                                className="text-[#5A5A40] text-xs font-bold gap-2"
                              >
                                <Eye size={14} /> Details
                              </Button>
                              {!isTrusteeView && (
                                <div className="flex gap-2">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => {
                                        setEditingId(debt.id);
                                        setNewProperty({
                                          name: debt.name,
                                          description: debt.description,
                                          category: debt.category,
                                          status: debt.status,
                                          priority: debt.priority || Priority.MEDIUM,
                                          value: debt.value,
                                          currency: debt.currency,
                                          notes: debt.notes,
                                          dueDate: debt.dueDate || "",
                                        });
                                        setIsAddModalOpen(true);
                                      }}
                                      className="text-[#5A5A40] text-xs font-bold gap-2"
                                    >
                                      <Pencil size={14} /> Edit
                                    </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => setPropertyToDeleteId(debt.id)}
                                    className="text-red-500 hover:bg-red-50 text-xs font-bold gap-2"
                                  >
                                    <Trash2 size={14} /> Clear
                                  </Button>
                                </div>
                              )}
                           </div>
                        </Card>
                     ))
                   ) : (
                     <Card className="col-span-full h-48 border-dashed border-[#e5e5d0] bg-white/50 flex flex-col items-center justify-center text-[#5A5A40]/40 space-y-2">
                        <Scale size={40} />
                        <p className="font-medium">All clear. No debts recorded.</p>
                     </Card>
                   )}
                </div>
              </motion.div>
            )}

            {view === "records" && (
              <motion.div 
                key="records"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-4xl mx-auto space-y-12"
              >
                <div className="bg-white rounded-[3rem] border border-[#e5e5d0] shadow-sm overflow-hidden">
                   <div className="bg-[#5A5A40] p-10 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div className="space-y-1">
                        <h2 className="font-heading text-4xl">My possessions</h2>
                        <p className="text-white/60 text-sm italic">Formal documentation of personal holdings & trusts.</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right hidden md:block">
                          <p className="text-[10px] uppercase font-bold tracking-widest text-white/40 mb-1">Generated On</p>
                          <p className="font-mono text-sm">{new Date().toLocaleDateString()}</p>
                        </div>
                      </div>
                   </div>

                   {trustee.name && (
                     <div className="p-8 bg-[#fcfcf9] border-b border-[#e5e5d0] flex flex-col md:flex-row gap-8 items-center">
                        <div className="w-16 h-16 rounded-2xl bg-[#5A5A40]/5 flex items-center justify-center text-[#5A5A40] shrink-0">
                          <UserCheck size={32} />
                        </div>
                        <div className="flex-1 text-center md:text-left">
                          <p className="text-[10px] font-bold text-[#5A5A40]/40 uppercase tracking-[0.2em] mb-1">Designated Trustee (Wasi)</p>
                          <h4 className="text-xl font-heading font-medium">{trustee.name}</h4>
                          <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-2">
                            {trustee.email && (
                              <a href={`mailto:${trustee.email}`} className="text-xs text-[#5A5A40]/60 hover:text-[#5A5A40] flex items-center gap-1">
                                <Mail size={12} /> {trustee.email}
                              </a>
                            )}
                            {trustee.phoneNumber && (
                              <a href={`tel:${trustee.phoneNumber}`} className="text-xs text-[#5A5A40]/60 hover:text-[#5A5A40] flex items-center gap-1">
                                <Phone size={12} /> {trustee.phoneNumber}
                              </a>
                            )}
                          </div>
                          {trustee.contactDetail && (
                            <p className="text-xs text-[#5A5A40]/40 mt-2 italic px-4 py-2 bg-[#5A5A40]/5 rounded-xl border border-[#5A5A40]/10">
                               Note: {trustee.contactDetail}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <Badge variant="outline" className="rounded-full px-6 py-2 border-[#5A5A40]/20 text-[#5A5A40]/60 italic">Official Record</Badge>
                          {isAccountEscalated && !isTrusteeView && (
                            <Button size="sm" onClick={handleTransferCredentials} className="bg-red-600 text-white rounded-full">Transfer</Button>
                          )}
                        </div>
                     </div>
                   )}

                   <div className="p-10 space-y-12">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-[#f0f0e0] pb-8">
                         <div className="space-y-1">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Valuation</p>
                            <p className="text-2xl font-heading text-[#5A5A40]">{stats.inCustodyValue.toLocaleString()} {properties[0]?.currency || 'USD'}</p>
                         </div>
                         <div className="space-y-1">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Recorded Items</p>
                            <p className="text-2xl font-heading text-[#5A5A40]">{stats.totalCount}</p>
                         </div>
                      </div>

                      <div className="space-y-12">
                        <Table>
                          <TableHeader className="bg-[#fcfcf9]">
                            <TableRow className="border-b-2 border-[#5A5A40]/10 hover:bg-transparent">
                              <TableHead className="w-[40%] text-[#5A5A40] font-bold uppercase text-[10px] tracking-widest py-6">Asset / Item Name</TableHead>
                              <TableHead className="text-[#5A5A40] font-bold uppercase text-[10px] tracking-widest py-6">Category / Type</TableHead>
                              <TableHead className="text-[#5A5A40] font-bold uppercase text-[10px] tracking-widest py-6 px-4 text-center">Status</TableHead>
                              <TableHead className="text-[#5A5A40] font-bold uppercase text-[10px] tracking-widest py-6 text-right">Value</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {properties
                              .sort((a, b) => a.status.localeCompare(b.status))
                              .map((item, index) => (
                              <TableRow key={item.id} className={`${index % 2 === 0 ? 'bg-transparent' : 'bg-[#fcfcf9]/30'} border-b border-[#f0f0e0] group hover:bg-[#5A5A40]/5 transition-colors`}>
                                <TableCell className="py-6">
                                  <div className="space-y-1">
                                    <p className="font-heading font-medium text-lg text-[#5A5A40]">{item.name}</p>
                                    <p className="text-xs text-[#5A5A40]/60 leading-relaxed max-w-md">{item.description}</p>
                                    {item.notes && (
                                      <p className="text-[10px] text-[#5A5A40]/40 italic mt-2 border-l-2 border-[#5A5A40]/10 pl-3">
                                        Note: {item.notes}
                                      </p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="py-6">
                                  <div className="flex flex-col gap-1">
                                    <span className="text-xs font-medium text-[#5A5A40]">{item.category}</span>
                                    <span className="text-[9px] text-[#5A5A40]/40 uppercase tracking-wider">Acquired: {new Date(item.dateAdded).toLocaleDateString()}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="py-6 text-center">
                                  <div className="flex flex-col items-center gap-2">
                                    <Badge variant="outline" className={`text-[9px] font-bold uppercase tracking-widest rounded-none border-[#e5e5d0] bg-white text-[#5A5A40]/60`}>
                                      {item.status}
                                    </Badge>
                                    {item.priority && (
                                      <span className={`text-[8px] font-bold uppercase px-2 py-0.5 rounded-full border ${getPriorityStyle(item.priority)}`}>
                                        {item.priority}
                                      </span >
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="py-6 text-right">
                                  <div className="flex flex-col items-end gap-1">
                                    <span className="font-mono text-base font-medium text-[#5A5A40]">{item.value?.toLocaleString()} {item.currency}</span>
                                    {!isTrusteeView && (
                                      <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        onClick={() => handleEditProperty(item.id)}
                                        className="h-7 w-7 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-white shadow-sm border border-[#f0f0e0]"
                                      >
                                        <Pencil size={12} className="text-[#5A5A40]" />
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {beneficiaries.length > 0 && (
                        <div className="space-y-8 pt-8 border-t border-[#f0f0e0]">
                           <div className="space-y-1">
                              <h3 className="font-heading text-3xl text-[#5A5A40]">Wasiyyah & Bequests</h3>
                              <p className="text-xs text-[#5A5A40]/40 uppercase tracking-widest font-bold">Discretionary assignments (Max 1/3 of total estate)</p>
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {beneficiaries.map(b => (
                                <div key={b.id} className="p-8 rounded-[2rem] border border-[#f0f0e0] bg-[#fcfcf9] space-y-4">
                                   <div className="flex justify-between items-start">
                                      <h4 className="font-heading text-xl font-medium text-[#5A5A40]">{b.name}</h4>
                                      <Badge variant="outline" className="rounded-full border-[#5A5A40]/20 text-[#5A5A40] bg-white font-mono">{b.allocation}</Badge>
                                   </div>
                                   <p className="text-sm text-[#5A5A40]/60 italic">Relationship: {b.relationship}</p>
                                   <div className="pt-4 border-t border-[#5A5A40]/5 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-[#5A5A40]/40 font-mono">
                                      {b.email && (
                                        <div className="flex items-center gap-2">
                                          <Mail size={10} /> {b.email}
                                        </div>
                                      )}
                                      {b.phoneNumber && (
                                        <div className="flex items-center gap-2">
                                          <Phone size={10} /> {b.phoneNumber}
                                        </div>
                                      )}
                                      {b.contact && (
                                        <div className="flex items-center gap-2">
                                           <MapPin size={10} /> {b.contact}
                                        </div>
                                      )}
                                   </div>
                                </div>
                              ))}
                           </div>
                        </div>
                      )}
                   </div>

                   <div className="p-10 pt-4 pb-12 text-center">
                      <div className="w-16 h-[1px] bg-[#f0f0e0] mx-auto mb-6" />
                      <p className="text-xs text-[#5A5A40]/40 italic max-w-md mx-auto">
                        This registry is provided to assist in the fulfillment of Islamic inheritance and trust duties. Please ensure your Wasi has secure access to this platform.
                      </p>
                   </div>
                </div>
              </motion.div>
            )}

            {view === "wasiyyah" && (
              <motion.div key="ws" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
                <div className="max-w-3xl mx-auto p-12 md:p-20 bg-white rounded-[3rem] border border-[#e5e5d0] text-center space-y-12 shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 left-0 w-full h-2 bg-[#5A5A40]" />
                   <div className="w-20 h-20 bg-[#5A5A40]/5 rounded-full flex items-center justify-center text-[#5A5A40] mx-auto transition-transform hover:scale-110 duration-500"><ShieldCheck size={40} /></div>
                   <h2 className="font-heading text-5xl md:text-6xl text-[#5A5A40] tracking-tight">Al-waṣiyyah</h2>
                   <div className="space-y-8 relative">
                      <p className="text-xl md:text-2xl text-[#5A5A40]/60 font-medium italic mb-(-4)">The Prophet ﷺ said:</p>
                      <p className="text-3xl md:text-4xl font-heading italic leading-relaxed text-[#1a1a1a]">“It is not right for a Muslim who has something to bequeath to stay two nights without having his will written.”</p>
                      <div className="flex justify-center pt-2">
                        <Badge variant="outline" className="text-base px-6 py-2 rounded-full border-[#5A5A40]/20 italic text-[#5A5A40]/60">Sahih al-Bukhari</Badge>
                      </div>
                   </div>
                   <div className="pt-8 text-[#5A5A40]/60 text-lg max-w-xl mx-auto leading-relaxed border-t border-[#f0f0e0] flex flex-col items-center gap-6">
                      <p>Preparation is the path to peace. Document your worldly affairs today to fulfill your spiritual obligations tomorrow.</p>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                  <Card className="rounded-[2.5rem] border-[#e5e5d0] p-10 space-y-8 bg-white shadow-sm">
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600"><UserCheck size={28} /></div>
                      <div>
                        <h3 className="font-heading text-2xl">Designated Trustee</h3>
                        <p className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest">Wasi / Executor</p>
                      </div>
                    </div>
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label htmlFor="trustee-name" className="text-xs font-bold text-[#5A5A40]/60 uppercase ml-2 cursor-pointer">Full Legal Name</label>
                        <Input 
                          id="trustee-name"
                          placeholder="Enter trustee's full legal name" 
                          value={trustee.name} 
                          onChange={(e) => setTrustee({...trustee, name: e.target.value})} 
                          className="rounded-2xl h-14 bg-[#fcfcf9] border-[#e5e5d0]" 
                          disabled={isTrusteeLocked}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label htmlFor="trustee-email" className="text-xs font-bold text-[#5A5A40]/60 uppercase ml-2 cursor-pointer">Email Address</label>
                          <Input 
                            id="trustee-email"
                            type="email"
                            placeholder="trustee@example.com" 
                            value={trustee.email} 
                            onChange={(e) => setTrustee({...trustee, email: e.target.value})} 
                            className="rounded-2xl h-14 bg-[#fcfcf9] border-[#e5e5d0]" 
                            disabled={isTrusteeLocked}
                          />
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="trustee-phone" className="text-xs font-bold text-[#5A5A40]/60 uppercase ml-2 cursor-pointer">Phone Number</label>
                          <Input 
                            id="trustee-phone"
                            placeholder="+234..." 
                            value={trustee.phoneNumber} 
                            onChange={(e) => setTrustee({...trustee, phoneNumber: e.target.value})} 
                            className="rounded-2xl h-14 bg-[#fcfcf9] border-[#e5e5d0]" 
                            disabled={isTrusteeLocked}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="trustee-contact" className="text-xs font-bold text-[#5A5A40]/60 uppercase ml-2 cursor-pointer">Additional Notes</label>
                        <Input 
                          id="trustee-contact"
                          placeholder="Specific instructions for the trustee" 
                          value={trustee.contactDetail} 
                          onChange={(e) => setTrustee({...trustee, contactDetail: e.target.value})} 
                          className="rounded-2xl h-14 bg-[#fcfcf9] border-[#e5e5d0]" 
                          disabled={isTrusteeLocked}
                        />
                      </div>
                    </div>
                    {!isTrusteeLocked ? (
                      <Button onClick={async () => { 
                        setIsTrusteeLocked(true); 
                        await syncTrusteeToCloud(true);
                        toast.success("Trustee identification locked for safety"); 
                      }} className="w-full rounded-2xl bg-[#5A5A40] h-14 text-base font-medium shadow-lg hover:shadow-indigo-500/10">Lock & Secure Records</Button>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-center p-4 bg-[#f5f7f2] border border-[#e0e7d5] rounded-2xl gap-2 text-[#4a5a3a] font-medium">
                          <ShieldCheck size={20} />
                          Identity Locked for Security
                        </div>
                        <div className="p-6 bg-[#fcfcf9] rounded-2xl border border-[#e5e5d0] space-y-4">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#5A5A40]/5 flex items-center justify-center text-[#5A5A40]"><UserCheck size={20} /></div>
                              <div>
                                <p className="text-[10px] font-bold text-[#5A5A40]/40 uppercase tracking-widest leading-none mb-1">Locked Trustee</p>
                                <p className="font-heading font-medium text-[#5A5A40]">{trustee.name}</p>
                              </div>
                           </div>
                           <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#f0f0e0]">
                              {trustee.email && (
                                <div className="flex items-center gap-3 text-xs text-[#5A5A40]/60">
                                   <Mail size={14} className="text-[#5A5A40]/40" /> {trustee.email}
                                </div>
                              )}
                              {trustee.phoneNumber && (
                                <div className="flex items-center gap-3 text-xs text-[#5A5A40]/60">
                                   <Phone size={14} className="text-[#5A5A40]/40" /> {trustee.phoneNumber}
                                </div>
                              )}
                           </div>
                           <Button 
                             variant="ghost" 
                             size="sm" 
                             onClick={() => setIsTrusteeLocked(false)} 
                             className="w-full text-[10px] uppercase font-bold tracking-widest text-[#5A5A40]/40 hover:text-red-500 hover:bg-red-50"
                           >
                             Unlock to Edit
                           </Button>
                           <Button 
                             onClick={handleTransferCredentials}
                             className="w-full rounded-2xl bg-red-600 text-white h-12 text-xs font-bold uppercase tracking-widest shadow-lg shadow-red-200 mt-2"
                           >
                             Transfer Credentials
                           </Button>
                        </div>
                      </div>
                    )}
                  </Card>

                  <Card className="rounded-[2.5rem] border-[#e5e5d0] p-10 space-y-8 bg-white shadow-sm">
                     <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600"><CheckCircle2 size={28} /></div>
                        <div>
                          <h3 className="font-heading text-2xl">Legacy Audit</h3>
                          <p className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest">Readiness Status</p>
                        </div>
                     </div>
                     <div className="space-y-3">
                        <PreparationStep label="Possessions categorized correctly" done={properties.length > 0} />
                        <PreparationStep label="Amanah/Trusts separated" done={properties.some(p => p.status === OwnershipStatus.TEMPORARY_HOLD)} />
                        <PreparationStep label="Debts clearly documented" done={properties.some(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES)} />
                        <PreparationStep label="Executors named and reached" done={!!trustee.name} />
                        <PreparationStep label="Discretionary bequests (1/3) fixed" done={beneficiaries.length > 0} />
                     </div>

                     <div className="pt-4 border-t border-[#f0f0e0] space-y-6">
                        <div className="flex items-center justify-between px-2">
                           <h4 className="text-xs font-bold uppercase text-[#5A5A40]/40 tracking-widest">Urgent Obligations</h4>
                           <Badge variant="outline" className="text-[9px] uppercase font-bold text-red-500 border-red-100 bg-red-50/50">Payments Required</Badge>
                        </div>
                        
                        <div className="space-y-3">
                           {properties
                             .filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES)
                             .slice(0, 3)
                             .map(debt => (
                                <div key={debt.id} className="p-4 rounded-2xl border border-[#f0f0e0] bg-[#fdfdfb] flex items-center justify-between group">
                                   <div>
                                      <p className="text-sm font-medium">{debt.name}</p>
                                      <p className="text-[10px] text-red-500 font-bold uppercase">{debt.value.toLocaleString()} {debt.currency}</p>
                                   </div>
                                   <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => handleEditProperty(debt.id)}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                   >
                                      <Pencil size={14} />
                                   </Button>
                                </div>
                             ))
                           }
                           {properties.filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES).length > 3 && (
                             <button onClick={() => setView("debts")} className="w-full py-2 text-[10px] font-bold uppercase text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors">
                                View all debts
                             </button>
                         )}
                         {properties.filter(p => p.category === PropertyCategory.DEBTS_AND_LIABILITIES).length === 0 && (
                            <p className="text-[10px] text-center text-[#5A5A40]/30 italic py-4">No outstanding debts recorded.</p>
                         )}
                      </div>
                   </div>

                     <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3 text-amber-800 text-xs italic leading-relaxed">
                        <Info size={16} className="shrink-0" />
                        External export has been disabled to keep your sensitive records secure within this platform.
                     </div>
                  </Card>

                  <Card className="rounded-[2.5rem] border-[#e5e5d0] p-10 space-y-8 bg-white shadow-sm md:col-span-2">
                     <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600"><Handshake size={28} /></div>
                          <div>
                            <h3 className="font-heading text-2xl">Beneficiaries & Bequests</h3>
                            <p className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest">Wasiyyah (Non-Heir) Assignments</p>
                          </div>
                        </div>
                        <Button 
                          onClick={() => {
                            setEditingBeneficiaryId(null);
                            setNewBeneficiary({ name: "", relationship: "", allocation: "", contact: "", email: "", phoneNumber: "" });
                            setIsBeneficiaryModalOpen(true);
                          }}
                          className="rounded-full bg-[#5A5A40] text-xs h-10 px-6 gap-2"
                        >
                          <Plus size={16} /> Add Beneficiary
                        </Button>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {beneficiaries.length > 0 ? (
                          beneficiaries.map(b => (
                            <div key={b.id} className="p-8 rounded-[2rem] border border-[#f0f0e0] bg-[#fdfdfb] flex flex-col justify-between transition-all hover:border-[#5A5A40]/20 group">
                               <div className="space-y-4">
                                  <div className="flex justify-between items-start">
                                     <div className="space-y-1">
                                       <h4 className="font-heading text-xl font-medium text-[#5A5A40]">{b.name}</h4>
                                       <p className="text-xs font-bold text-[#5A5A40]/40 uppercase tracking-widest">{b.relationship}</p>
                                     </div>
                                     <Badge className="bg-[#5A5A40]/5 text-[#5A5A40] border-[#5A5A40]/10 px-3 py-1 font-mono text-xs">{b.allocation}</Badge>
                                  </div>
                                  
                                  <div className="space-y-2 pt-2 border-t border-[#f0f0e0]/50">
                                     {b.email && (
                                       <div className="flex items-center gap-3 text-[11px] text-[#5A5A40]/60">
                                          <Mail size={12} className="text-[#5A5A40]/30" />
                                          <span className="truncate">{b.email}</span>
                                       </div>
                                     )}
                                     {b.phoneNumber && (
                                       <div className="flex items-center gap-3 text-[11px] text-[#5A5A40]/60">
                                          <Phone size={12} className="text-[#5A5A40]/30" />
                                          <span>{b.phoneNumber}</span>
                                       </div>
                                     )}
                                     {b.contact && (
                                       <div className="flex items-center gap-3 text-[11px] text-[#5A5A40]/60">
                                          <MapPin size={12} className="text-[#5A5A40]/30" />
                                          <span className="truncate">{b.contact}</span>
                                       </div>
                                     )}
                                  </div>
                               </div>
                               <div className="flex justify-end gap-2 mt-8 pt-4 border-t border-[#f0f0e0]/50">
                                  <Button variant="ghost" size="sm" onClick={() => { setEditingBeneficiaryId(b.id); setNewBeneficiary(b); setIsBeneficiaryModalOpen(true); }} className="text-[#5A5A40] hover:bg-[#5A5A40]/5 gap-2 px-3 h-8 rounded-full text-[10px] font-bold uppercase">
                                    <Pencil size={14} /> Edit
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => handleDeleteBeneficiary(b.id)} className="text-red-500 hover:bg-red-50 gap-2 px-3 h-8 rounded-full text-[10px] font-bold uppercase">
                                    <Trash2 size={14} /> Delete
                                  </Button>
                               </div>
                            </div>
                          ))
                        ) : (
                          <div className="col-span-full py-12 text-center border-2 border-dashed border-[#f0f0e0] rounded-3xl opacity-40">
                             <p className="text-sm">No specific bequests added yet.</p>
                             <p className="text-[10px] uppercase font-bold tracking-widest mt-1">Remember: Max 1/3 of total estate</p>
                          </div>
                        )}
                     </div>
                  </Card>
                </div>
              </motion.div>
            )}

            {view === "profile" && (
              <motion.div key="profile" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="max-w-xl mx-auto space-y-8">
                <header>
                  <h2 className="font-heading text-4xl font-medium mb-2">My Profile</h2>
                  <p className="text-[#5A5A40]/60 text-lg">Manage your personal identification details.</p>
                </header>

                <Card className="rounded-[2.5rem] border-[#e5e5d0] bg-white p-10 shadow-sm relative overflow-hidden">
                   {profileLoading ? (
                     <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                          <ShieldCheck size={40} className="text-[#5A5A40]" />
                        </motion.div>
                        <p className="text-sm font-bold uppercase tracking-widest text-[#5A5A40]/40">Loading Profile...</p>
                     </div>
                   ) : profileData ? (
                     <form onSubmit={handleUpdateProfile} className="space-y-6">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Full Name</label>
                          <div className="relative">
                            <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                            <Input 
                              value={profileData.displayName}
                              onChange={(e) => setProfileData({...profileData, displayName: e.target.value})}
                              className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0]" 
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-1">
                             <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Date of Birth</label>
                             <div className="relative">
                               <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                               <Input 
                                 type="date"
                                 value={profileData.dateOfBirth}
                                 onChange={(e) => setProfileData({...profileData, dateOfBirth: e.target.value})}
                                 className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0]" 
                               />
                             </div>
                           </div>
                           <div className="space-y-1">
                             <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Phone Number</label>
                             <div className="relative">
                               <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                               <Input 
                                 value={profileData.phoneNumber}
                                 onChange={(e) => setProfileData({...profileData, phoneNumber: e.target.value})}
                                 className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0]" 
                               />
                             </div>
                           </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-[#5A5A40]/40 ml-2 tracking-widest">Location</label>
                          <div className="relative">
                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A40]/40" size={16} />
                            <Input 
                              value={profileData.location}
                              onChange={(e) => setProfileData({...profileData, location: e.target.value})}
                              className="pl-11 rounded-xl h-12 bg-[#fdfdfb] border-[#e5e5d0]" 
                            />
                          </div>
                        </div>

                        <div className="pt-6 border-t border-[#f0f0e0] flex items-center justify-between gap-4">
                           <Button type="button" variant="outline" onClick={handleForgotPassword} className="rounded-xl border-[#e5e5d0] text-xs h-12 flex-1">
                              Reset Password
                           </Button>
                           <Button type="submit" disabled={isSubmitting} className="rounded-xl bg-[#5A5A40] text-xs h-12 flex-1">
                              {isSubmitting ? "Updating..." : "Save Changes"}
                           </Button>
                        </div>
                     </form>
                   ) : (
                     <div className="py-20 text-center opacity-40">
                        <UserCheck size={40} className="mx-auto mb-2" />
                        <p className="text-sm">No profile data found.</p>
                     </div>
                   )}
                </Card>

                <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100 flex items-center gap-4">
                   <AlertTriangle className="text-amber-600 shrink-0" size={20} />
                   <div className="space-y-1">
                      <p className="text-xs font-bold text-amber-900 uppercase tracking-widest">Identity Security</p>
                      <p className="text-[10px] text-amber-800 leading-relaxed italic">Updating your email address requires a different verification process. Contact support if your primary email changes.</p>
                   </div>
                </div>
              </motion.div>
            )}

            {view === "pricing" && user && (
              <Pricing userId={user.uid} onSuccess={() => setView("dashboard")} />
            )}
          </AnimatePresence>
        </div>
      </main>

      <Dialog open={isTransferConfirmOpen} onOpenChange={setIsTransferConfirmOpen}>
        <DialogContent className="sm:max-w-md bg-white rounded-[2.5rem] p-0 overflow-hidden border-[#e5e5d0] shadow-2xl">
          <div className="bg-[#5A5A40] p-8 text-white">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl font-medium">Identity Verification</DialogTitle>
              <DialogDescription className="text-white/80">Re-enter your password to authorize the secure transfer of credentials to your trustee.</DialogDescription>
            </DialogHeader>
          </div>
          <div className="p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Account Password</label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={transferPassword} 
                onChange={(e) => setTransferPassword(e.target.value)} 
                className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
              />
            </div>
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3 text-amber-800 text-[10px] italic leading-relaxed">
              <ShieldCheck size={16} className="shrink-0" />
              This is a high-security action. Your trustee will receive emergency access protocols for your digital estate.
            </div>
          </div>
          <DialogFooter className="px-8 pb-8 gap-3">
            <Button variant="ghost" onClick={() => setIsTransferConfirmOpen(false)} className="rounded-full flex-1">Cancel</Button>
            <Button 
              onClick={confirmTransferAndVerify} 
              disabled={isVerifyingPassword}
              className="rounded-full bg-[#5A5A40] text-white flex-1 h-12 shadow-lg shadow-[#5A5A40]/20"
            >
              {isVerifyingPassword ? "Verifying..." : "Authorize Transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isBeneficiaryModalOpen} onOpenChange={setIsBeneficiaryModalOpen}>
        <DialogContent className="sm:max-w-md bg-white rounded-[2.5rem] p-0 overflow-hidden border-[#e5e5d0] shadow-2xl">
           <div className="bg-[#5A5A40] p-10 text-white relative">
              <Handshake size={80} className="absolute -right-4 -bottom-4 opacity-10" />
              <DialogHeader><DialogTitle className="font-heading text-3xl font-medium">{editingBeneficiaryId ? "Edit Beneficiary" : "Add Beneficiary"}</DialogTitle></DialogHeader>
           </div>
           <div className="p-10 space-y-6">
              <div className="space-y-2">
                 <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Name / Organization</label>
                 <Input 
                   placeholder="e.g. Al-Amanah Foundation" 
                   value={newBeneficiary.name} 
                   onChange={(e) => setNewBeneficiary({...newBeneficiary, name: e.target.value})} 
                   className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                 />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Relationship</label>
                   <Input 
                     placeholder="e.g. Charity" 
                     value={newBeneficiary.relationship} 
                     onChange={(e) => setNewBeneficiary({...newBeneficiary, relationship: e.target.value})} 
                     className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                   />
                 </div>
                 <div className="space-y-2">
                   <div className="flex justify-between items-center px-1">
                     <label className="text-xs font-bold uppercase text-[#5A5A40]/50">Allocation / Gift</label>
                     <span className="text-[9px] text-[#5A5A40]/30 font-bold uppercase tracking-tighter">Fixed / % / Ratio</span>
                   </div>
                   <Input 
                     placeholder="e.g. 1/3, 20%, or 5k USD" 
                     value={newBeneficiary.allocation} 
                     onChange={(e) => setNewBeneficiary({...newBeneficiary, allocation: e.target.value})} 
                     className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                   />
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Email Address</label>
                   <Input 
                     type="email"
                     placeholder="beneficiary@mail.com" 
                     value={newBeneficiary.email} 
                     onChange={(e) => setNewBeneficiary({...newBeneficiary, email: e.target.value})} 
                     className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                   />
                 </div>
                 <div className="space-y-2">
                   <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Phone Number</label>
                   <Input 
                     placeholder="+234..." 
                     value={newBeneficiary.phoneNumber} 
                     onChange={(e) => setNewBeneficiary({...newBeneficiary, phoneNumber: e.target.value})} 
                     className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                   />
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Physical Address / Notes (Optional)</label>
                 <Input 
                   placeholder="Residential address or specific notes" 
                   value={newBeneficiary.contact} 
                   onChange={(e) => setNewBeneficiary({...newBeneficiary, contact: e.target.value})} 
                   className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" 
                 />
              </div>
           </div>
           <DialogFooter className="px-10 pb-10 flex gap-3">
              <Button variant="ghost" onClick={() => setIsBeneficiaryModalOpen(false)} className="rounded-full flex-1 h-12">Cancel</Button>
              <Button onClick={handleSaveBeneficiary} className="rounded-full bg-[#5A5A40] flex-1 h-12 shadow-lg shadow-[#5A5A40]/20">Save assignment</Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-xl bg-white rounded-[2.5rem] p-0 overflow-hidden border-[#e5e5d0] shadow-2xl">
           <div className="bg-[#5A5A40] p-10 text-white relative">
              <ShieldCheck size={120} className="absolute -right-8 -bottom-8 opacity-10" />
              <DialogHeader><DialogTitle className="font-heading text-3xl font-medium">{editingId ? "Edit Record" : "New Selection"}</DialogTitle></DialogHeader>
           </div>
           <div className="p-10 space-y-6 max-h-[70vh] overflow-y-auto">
              {editingId && propertyHistory.length > 0 && (
                <div className="space-y-4 mb-8 p-4 bg-[#fdfdfb] border border-[#e5e5d0] rounded-2xl">
                   <h4 className="text-xs font-bold uppercase text-[#5A5A40]/40 tracking-widest flex items-center gap-2">
                     <History size={14} /> Change History
                   </h4>
                   <div className="space-y-3">
                      {propertyHistory.map((log) => (
                        <div key={log.id} className="text-[10px] leading-relaxed border-l-2 border-[#5A5A40]/10 pl-3 py-1">
                           <span className="font-bold text-[#5A5A40]">{log.field.charAt(0).toUpperCase() + log.field.slice(1)}</span> changed from 
                           <span className="text-gray-400 italic mx-1">"{log.oldValue}"</span> to 
                           <span className="text-[#5A5A40] font-medium mx-1">"{log.newValue}"</span>
                           <div className="text-[#5A5A40]/30 mt-0.5">{new Date(log.timestamp).toLocaleString()}</div>
                        </div>
                      ))}
                   </div>
                </div>
              )}
              <div className="space-y-2"><label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Asset Description</label><Input placeholder="e.g. My Savings, Borrowed Lawn Mower" value={newProperty.name} onChange={(e) => setNewProperty({...newProperty, name: e.target.value})} className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Domain Category</label>
                  <Select value={newProperty.category || PropertyCategory.REAL_ESTATE} onValueChange={(v) => setNewProperty({...newProperty, category: v as any})}><SelectTrigger className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]"><SelectValue /></SelectTrigger><SelectContent className="rounded-xl">{Object.values(PropertyCategory).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Ownership Type</label>
                  <Select value={newProperty.status || OwnershipStatus.IN_CUSTODY} onValueChange={(v) => setNewProperty({...newProperty, status: v as any})}><SelectTrigger className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]"><SelectValue /></SelectTrigger><SelectContent className="rounded-xl">{Object.values(OwnershipStatus).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Financial Value</label><Input type="number" placeholder="0.00" value={newProperty.value} onChange={(e) => setNewProperty({...newProperty, value: parseFloat(e.target.value) || 0})} className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" /></div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Priority Level</label>
                  <Select value={newProperty.priority || Priority.MEDIUM} onValueChange={(v) => setNewProperty({...newProperty, priority: v as any})}><SelectTrigger className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]"><SelectValue /></SelectTrigger><SelectContent className="rounded-xl">{Object.values(Priority).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2"><label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Currency Code</label><Input value={newProperty.currency} onChange={(e) => setNewProperty({...newProperty, currency: e.target.value})} className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" /></div>
                 {newProperty.category === PropertyCategory.DEBTS_AND_LIABILITIES && (
                   <div className="space-y-2">
                     <label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Due Date / Deadline</label>
                     <Input type="date" value={newProperty.dueDate} onChange={(e) => setNewProperty({...newProperty, dueDate: e.target.value})} className="rounded-[1.2rem] h-14 bg-[#fdfdfb] border-[#e5e5d0]" />
                   </div>
                 )}
              </div>
              <div className="space-y-2"><label className="text-xs font-bold uppercase text-[#5A5A40]/50 ml-1">Legal Notes (Heir Instructions)</label><textarea placeholder="Specify any trust details, dates, or specific heirs for this item..." value={newProperty.notes} onChange={(e) => setNewProperty({...newProperty, notes: e.target.value})} className="w-full rounded-[1.2rem] border border-[#e5e5d0] p-5 text-sm h-32 focus:outline-none focus:ring-2 focus:ring-[#5A5A40]/10 bg-[#fdfdfb]" /></div>
           </div>
           <DialogFooter className="px-10 pb-10"><Button variant="ghost" onClick={() => setIsAddModalOpen(false)} className="rounded-full px-8 h-12">Discard</Button><Button onClick={handleAddProperty} className="rounded-full bg-[#5A5A40] px-10 h-12 shadow-lg shadow-[#5A5A40]/20">Commit Entry</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingHistoryId} onOpenChange={(open) => !open && setViewingHistoryId(null)}>
        <DialogContent className="sm:max-w-2xl bg-white rounded-[2.5rem] p-0 overflow-hidden border-[#e5e5d0] shadow-2xl">
           <div className="bg-[#5A5A40] p-10 text-white relative">
              <History size={120} className="absolute -right-8 -bottom-8 opacity-10" />
              <DialogHeader>
                <DialogTitle className="font-heading text-3xl font-medium">History Log</DialogTitle>
                <DialogDescription className="text-white/60">Full audit trail of all changes made to this record.</DialogDescription>
              </DialogHeader>
           </div>
           <div className="p-10 space-y-6 max-h-[60vh] overflow-y-auto">
              {viewingHistoryId && propertyHistory.length > 0 ? (
                <div className="space-y-6">
                   <div className="p-6 bg-[#fdfdfb] border border-[#e5e5d0] rounded-3xl">
                      <p className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest mb-1">Item Title</p>
                      <h4 className="text-2xl font-heading font-medium text-[#1a1a1a]">{properties.find(p => p.id === viewingHistoryId)?.name}</h4>
                   </div>
                   
                   <div className="space-y-4">
                      {propertyHistory.map((log, idx) => (
                        <div key={log.id} className="relative pl-8 pb-4">
                           {idx !== propertyHistory.length - 1 && (
                             <div className="absolute left-[7px] top-4 bottom-0 w-[2px] bg-[#5A5A40]/10" />
                           )}
                           <div className="absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 border-[#5A5A40] bg-white flex items-center justify-center">
                              <div className="w-1.5 h-1.5 rounded-full bg-[#5A5A40]" />
                           </div>
                           <div className="p-5 rounded-2xl bg-[#fcfcf9] border border-[#e5e5d0] group hover:border-[#5A5A40]/20 transition-all">
                              <div className="flex justify-between items-start mb-2">
                                <Badge variant="ghost" className="bg-[#5A5A40]/5 text-[#5A5A40] font-bold text-[10px] uppercase tracking-wider">{log.field}</Badge>
                                <span className="text-[10px] text-[#5A5A40]/40 font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Before</p>
                                  <p className="text-sm italic text-gray-500 bg-white p-2 rounded-lg border border-[#f0f0e0] line-clamp-2">"{log.oldValue}"</p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold text-[#5A5A40]/60 uppercase mb-1">After</p>
                                  <p className="text-sm font-medium text-[#1a1a1a] bg-white p-2 rounded-lg border border-[#f0f0e0] line-clamp-2">"{log.newValue}"</p>
                                </div>
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center space-y-4 text-[#5A5A40]/40">
                   <div className="w-16 h-16 rounded-full bg-[#5A5A40]/5 flex items-center justify-center"><History size={32} /></div>
                   <p className="max-w-[200px]">No modification history found for this property.</p>
                </div>
              )}
           </div>
           <DialogFooter className="px-10 pb-10"><Button onClick={() => setViewingHistoryId(null)} className="rounded-full bg-[#5A5A40] px-10 h-12 shadow-lg shadow-[#5A5A40]/20">Close Logs</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingDetailId} onOpenChange={(open) => !open && setViewingDetailId(null)}>
        <DialogContent className="sm:max-w-xl bg-white rounded-[2.5rem] p-0 overflow-hidden border-[#e5e5d0] shadow-2xl">
           <div className="bg-[#5A5A40] p-10 text-white relative">
              <ShieldCheck size={120} className="absolute -right-8 -bottom-8 opacity-10" />
              <DialogHeader>
                <DialogTitle className="font-heading text-3xl font-medium">Record Profile</DialogTitle>
                <DialogDescription className="text-white/60">Comprehensive details for historical record.</DialogDescription>
              </DialogHeader>
           </div>
           <div className="p-10 space-y-8 max-h-[70vh] overflow-y-auto">
              {viewingDetailId && properties.find(p => p.id === viewingDetailId) && (
                <>
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-[#5A5A40]/40 tracking-widest">Property Name</p>
                    <h3 className="text-3xl font-heading font-medium text-[#1a1a1a]">{properties.find(p => p.id === viewingDetailId)!.name}</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Classification</p>
                        <Badge variant="ghost" className="bg-[#5A5A40]/5 text-[#5A5A40] mt-1">{properties.find(p => p.id === viewingDetailId)!.category}</Badge>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Ownership Status</p>
                        <Badge className={`rounded-full px-4 border text-[10px] mt-1 ${getStatusStyle(properties.find(p => p.id === viewingDetailId)!.status)}`}>
                          {properties.find(p => p.id === viewingDetailId)!.status}
                        </Badge>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Appraised Value</p>
                        <p className="text-2xl font-mono font-medium text-[#1a1a1a]">
                          {properties.find(p => p.id === viewingDetailId)!.value?.toLocaleString()} 
                          <span className="text-sm font-bold text-gray-400 ml-2 uppercase">{properties.find(p => p.id === viewingDetailId)!.currency}</span>
                        </p>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Date Recorded</p>
                        <p className="text-sm font-medium text-gray-600 mt-1">{new Date(properties.find(p => p.id === viewingDetailId)!.dateAdded).toLocaleDateString()}</p>
                     </div>
                  </div>

                  <div className="space-y-2">
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Description</p>
                     <p className="text-sm text-[#5A5A40]/80 leading-relaxed bg-[#fcfcf9] p-4 rounded-2xl border border-[#f0f0e0]">
                       {properties.find(p => p.id === viewingDetailId)!.description || "No specific description provided."}
                     </p>
                  </div>

                  {properties.find(p => p.id === viewingDetailId)!.notes && (
                    <div className="space-y-2 p-6 rounded-3xl bg-amber-50/30 border border-amber-100/50">
                       <p className="text-[10px] font-bold text-amber-600/60 uppercase tracking-widest flex items-center gap-2">
                         <Info size={14} /> Heir Instructions & Trust Notes
                       </p>
                       <p className="text-sm text-amber-900/80 italic leading-relaxed whitespace-pre-wrap">
                         {properties.find(p => p.id === viewingDetailId)!.notes}
                       </p>
                    </div>
                  )}
                </>
              )}
           </div>
           <DialogFooter className="px-10 pb-10">
             <Button 
               variant="outline" 
               onClick={() => {
                 const p = properties.find(entry => entry.id === viewingDetailId);
                 if (p) {
                   setViewingDetailId(null);
                   setEditingId(p.id);
                   setNewProperty({
                     name: p.name,
                     description: p.description,
                     category: p.category,
                     status: p.status,
                     priority: p.priority || Priority.MEDIUM,
                     value: p.value,
                     currency: p.currency,
                     notes: p.notes,
                     dueDate: p.dueDate || "",
                   });
                   setIsAddModalOpen(true);
                 }
               }} 
               className="rounded-full border-[#5A5A40] text-[#5A5A40] px-8 h-12"
             >
               Modify Record
             </Button>
             <Button onClick={() => setViewingDetailId(null)} className="rounded-full bg-[#5A5A40] px-10 h-12 shadow-lg shadow-[#5A5A40]/20">Close Profile</Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!propertyToDeleteId} onOpenChange={(open) => !open && setPropertyToDeleteId(null)}>
        <DialogContent className="sm:max-w-md bg-white rounded-[2.5rem] p-0 overflow-hidden border-red-100 shadow-2xl">
          <div className="bg-red-500 p-8 text-white">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl font-medium">Confirm Deletion</DialogTitle>
              <DialogDescription className="text-white/80">Are you sure you want to remove this record? This action cannot be undone.</DialogDescription>
            </DialogHeader>
          </div>
          <div className="p-8 space-y-6">
            <div className="p-4 bg-red-50/50 border border-red-100 rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-red-500 shrink-0 shadow-sm"><Trash2 size={24} /></div>
              <div>
                <p className="font-medium text-red-900">{propertyToDeleteId && properties.find(p => p.id === propertyToDeleteId)?.name}</p>
                <p className="text-xs text-red-700/60 font-bold uppercase tracking-widest mt-0.5">Permanent Removal</p>
              </div>
            </div>
          </div>
          <DialogFooter className="px-8 pb-8 gap-3 sm:gap-0">
            <Button variant="ghost" onClick={() => setPropertyToDeleteId(null)} className="rounded-full px-6">Cancel</Button>
            <Button onClick={confirmDeleteProperty} className="rounded-full bg-red-500 text-white hover:bg-red-600 px-8">Confirm Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>

  );
}

function NavItem({ icon, label, active, onClick, disabled = false, className = "" }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void, disabled?: boolean, className?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} className={`flex flex-col md:flex-row items-center gap-1.5 md:gap-4 p-2 md:px-8 md:py-4 transition-all relative group flex-1 md:w-full ${active ? "text-[#5A5A40] md:bg-[#5A5A40] md:text-white" : "text-[#5A5A40]/50 hover:bg-[#5A5A40]/5"} ${disabled ? "opacity-30" : ""} ${className} overflow-hidden`}>
      <span className={`shrink-0 transition-transform ${active ? "scale-110" : "group-hover:scale-110"}`}>{icon}</span>
      <span className="text-[10px] md:text-base font-medium tracking-tight whitespace-nowrap">{label}</span>
      {active && (
        <>
          <motion.div layoutId="navM" className="absolute top-0 left-1/4 right-1/4 h-1 bg-[#5A5A40] rounded-full md:hidden" />
          <motion.div layoutId="navD" className="absolute right-0 top-0 bottom-0 w-1.5 bg-[#4a4a35] rounded-l-full hidden md:block" />
        </>
      )}
    </button>
  );
}

function StatCard({ label, value, subValue, icon, onClick, cursor }: { label: string, value: string, subValue: string, icon: React.ReactNode, onClick?: () => void, cursor?: string }) {
  return (
    <Card 
      onClick={onClick} 
      style={{ cursor: cursor || 'default' }}
      className="rounded-[2.5rem] border-[#e5e5d0] bg-white p-8 hover:shadow-xl hover:border-[#5A5A40]/30 transition-all duration-500 overflow-hidden relative group"
    >
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#5A5A40]/[0.02] rounded-full transition-transform group-hover:scale-150 duration-700" />
      <div className="p-3.5 bg-[#5A5A40]/5 rounded-2xl w-fit mb-8 group-hover:bg-[#5A5A40]/10 transition-colors">{icon}</div>
      <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#5A5A40]/30 mb-2">{label}</p>
      <h3 className="text-4xl font-heading font-medium tracking-tighter mb-2 text-[#1a1a1a]">{value}</h3>
      <p className="text-[10px] text-[#5A5A40]/50 font-medium">{subValue}</p>
    </Card>
  );
}

function PreparationStep({ label, done }: { label: string, done: boolean }) {
  return (
    <div className="flex items-center justify-between p-4 bg-[#fdfdfb] border border-[#f0f0e0] rounded-2xl transition-colors hover:border-[#5A5A40]/20">
      <span className="text-sm font-medium text-[#5A5A40]/70">{label}</span>
      {done ? <div className="w-6 h-6 bg-green-50 rounded-full flex items-center justify-center text-green-500"><CheckCircle2 size={16} /></div> : <div className="w-5 h-5 rounded-full border-2 border-[#e5e5d0]" />}
    </div>
  );
}

function ActionItem({ title, desc, icon, onClick }: { title: string, desc: string, icon: React.ReactNode, onClick?: () => void }) {
  return (
    <button onClick={onClick} className="w-full p-4 rounded-2xl bg-[#fdfdfb] border border-[#f0f0e0] flex items-center gap-4 group transition-all hover:bg-white hover:border-[#5A5A40]/20 hover:shadow-sm">
      <div className="w-10 h-10 rounded-xl bg-white border border-[#f0f0e0] flex items-center justify-center text-[#5A5A40] group-hover:bg-[#5A5A40] group-hover:text-white transition-all">{icon}</div>
      <div className="flex-1 text-left">
        <p className="text-sm font-bold text-[#1a1a1a]">{title}</p>
        <p className="text-[10px] text-[#5A5A40]/50">{desc}</p>
      </div>
    </button>
  );
}

function getStatusStyle(status: OwnershipStatus) {
  switch (status) {
    case OwnershipStatus.IN_CUSTODY: return "bg-[#f5f7f2] text-[#4a5a3a] border-[#e0e7d5]";
    case OwnershipStatus.LEASED_OUT: return "bg-indigo-50 text-indigo-700 border-indigo-100";
    case OwnershipStatus.BORROWED_OR_RENTED: return "bg-amber-50 text-amber-700 border-amber-100";
    case OwnershipStatus.TEMPORARY_HOLD: return "bg-sky-50 text-sky-700 border-sky-100";
    default: return "bg-[#f9f9f9] text-[#666]";
  }
}

function getPriorityStyle(priority?: Priority) {
  switch (priority) {
    case Priority.HIGH: return "bg-red-50 text-red-700 border-red-100";
    case Priority.MEDIUM: return "bg-amber-50 text-amber-700 border-amber-100";
    case Priority.LOW: return "bg-green-50 text-green-700 border-green-100";
    default: return "bg-gray-50 text-gray-700 border-gray-100";
  }
}
