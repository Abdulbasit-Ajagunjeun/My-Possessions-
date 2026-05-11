import React from 'react';
import { motion } from 'motion/react';
import { Check, Shield, Star, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { toast } from 'sonner';

interface PricingProps {
  userId: string;
  onSuccess: () => void;
}

export const Pricing: React.FC<PricingProps> = ({ userId, onSuccess }) => {
  const [loading, setLoading] = React.useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: 'price_premium_placeholder', // You would replace this with your actual Stripe Price ID
          userId: userId,
          successUrl: window.location.origin + '?session_id={CHECKOUT_SESSION_ID}',
          cancelUrl: window.location.origin,
        }),
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || 'Failed to create checkout session');
      }
    } catch (error: any) {
      console.error(error);
      toast.error("Checkout failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12 py-12">
      <div className="text-center space-y-4">
        <h2 className="font-heading text-5xl text-[#5A5A40]">Choose Your Security Level</h2>
        <p className="text-[#5A5A40]/60 max-w-2xl mx-auto">
          Secure your legacy with professional-grade tools. Upgrade to unlock advanced protection and emergency automation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {/* Free Plan */}
        <Card className="rounded-[2.5rem] border-[#f0f0e0] bg-[#fdfdfb] flex flex-col transition-all hover:border-[#5A5A40]/10">
          <CardHeader className="p-8 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#f0f0e0] flex items-center justify-center mb-6">
              <Shield size={24} className="text-[#5A5A40]/40" />
            </div>
            <CardTitle className="font-heading text-2xl text-[#5A5A40]">Standard</CardTitle>
            <CardDescription className="text-xs uppercase tracking-widest font-bold">Free Forever</CardDescription>
          </CardHeader>
          <CardContent className="p-8 pt-0 space-y-6 flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-heading text-[#5A5A40]">$0</span>
              <span className="text-sm text-[#5A5A40]/40">/month</span>
            </div>
            <ul className="space-y-4">
              <PricingItem text="Estate Registry (Max 10 assets)" />
              <PricingItem text="Basic Wasiyyah (Bequest) tools" />
              <PricingItem text="Legacy Beneficiaries" />
              <PricingItem text="Manual Backup" />
              <PricingItem text="Standard Support" inactive />
              <PricingItem text="Emergency Switch" inactive />
            </ul>
          </CardContent>
          <CardFooter className="p-8 pt-0">
            <Button variant="outline" className="w-full rounded-full h-12 border-[#5A5A40]/20 text-[#5A5A40] opacity-50 cursor-not-allowed">
              Current Plan
            </Button>
          </CardFooter>
        </Card>

        {/* Premium Plan */}
        <Card className="rounded-[2.5rem] border-[#5A5A40]/10 bg-white flex flex-col relative overflow-hidden shadow-xl shadow-[#5A5A40]/5 transition-all hover:scale-[1.02]">
          <div className="absolute top-0 right-0 p-4">
            <Badge className="bg-[#5A5A40] text-white rounded-full px-4 py-1 flex items-center gap-2">
              <Star size={12} fill="currentColor" /> MOST POPULAR
            </Badge>
          </div>
          <CardHeader className="p-8 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-[#5A5A40]/5 flex items-center justify-center mb-6">
              <Zap size={24} className="text-[#5A5A40]" />
            </div>
            <CardTitle className="font-heading text-2xl text-[#5A5A40]">Premium Vault</CardTitle>
            <CardDescription className="text-xs uppercase tracking-widest font-bold text-[#5A5A40]">Advanced Legacy Guard</CardDescription>
          </CardHeader>
          <CardContent className="p-8 pt-0 space-y-6 flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-heading text-[#5A5A40]">$9.99</span>
              <span className="text-sm text-[#5A5A40]/40">/month</span>
            </div>
            <ul className="space-y-4">
              <PricingItem text="Unlimited Assets Registry" highlighted />
              <PricingItem text="Smart Emergency Escalation" highlighted />
              <PricingItem text="Automated 'Dead Man's Switch'" highlighted />
              <PricingItem text="Encrypted Document Vault" highlighted />
              <PricingItem text="Priority 24/7 Concierge Support" highlighted />
              <PricingItem text="Custom Legal Document Generation" highlighted />
            </ul>
          </CardContent>
          <CardFooter className="p-8 pt-0">
            <Button 
              onClick={handleUpgrade}
              disabled={loading}
              className="w-full rounded-full h-12 bg-[#5A5A40] text-white hover:bg-[#4A4A30] transition-colors"
            >
              {loading ? "Redirecting..." : "Upgrade Now"}
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="max-w-3xl mx-auto p-8 rounded-[2rem] bg-[#5A5A40]/5 border border-[#5A5A40]/10 flex flex-col md:flex-row items-center gap-8">
        <div className="flex-1 space-y-2 text-center md:text-left">
          <h4 className="font-heading text-xl text-[#5A5A40]">Enterprise / Institutional?</h4>
          <p className="text-sm text-[#5A5A40]/60">
            Are you a legal firm or religious organization managing multiple estates? Contact us for specialized white-label solutions.
          </p>
        </div>
        <Button variant="outline" className="rounded-full border-[#5A5A40]/20 text-[#5A5A40]">
          Contact Sales
        </Button>
      </div>
    </div>
  );
};

const PricingItem: React.FC<{ text: string; inactive?: boolean; highlighted?: boolean }> = ({ text, inactive, highlighted }) => (
  <li className={`flex items-center gap-3 text-sm ${inactive ? 'text-[#5A5A40]/20 line-through' : 'text-[#5A5A40]/70'}`}>
    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${highlighted ? 'bg-[#5A5A40]/10' : 'bg-[#f0f0e0]/50'}`}>
      <Check size={12} className={highlighted ? 'text-[#5A5A40]' : 'text-[#5A5A40]/30'} />
    </div>
    <span className={highlighted ? 'font-medium text-[#5A5A40]' : ''}>{text}</span>
  </li>
);
