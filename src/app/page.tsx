"use client";

import React, { useState } from "react";
import { Header } from "@/components/header";
import { HeroSection } from "@/components/hero-section";
import { FeaturesGrid } from "@/components/features-grid";
import { HowItWorks } from "@/components/how-it-works";
import { Footer } from "@/components/footer";

export default function Home() {
  const [userType, setUserType] = useState<"recruiter" | "jobseeker">(
    "jobseeker",
  );

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <HeroSection userType={userType} onUserTypeChange={setUserType} />
        <FeaturesGrid />
        <HowItWorks />
      </main>
      <Footer />
    </div>
  );
}
