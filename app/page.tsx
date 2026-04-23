'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Onboarding } from '@/components/Onboarding/Onboarding';

export default function Home() {
  const router = useRouter();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if onboarding is complete
    const onboardingComplete = localStorage.getItem('onboarding_complete');
    
    if (onboardingComplete === 'true') {
      // Redirect to dashboard
      router.push('/dashboard');
    } else {
      setShowOnboarding(true);
      setLoading(false);
    }
  }, [router]);

  const handleOnboardingComplete = () => {
    router.push('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (showOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return null;
}
