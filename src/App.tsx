/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { I18nProvider } from './i18n';
import { aujDemoService } from './services/auj-service';
import type { PlatformSnapshot, Role, UserAccount } from './types/domain';
import { PublicLayout, type PublicRoute } from './components/layouts/PublicLayout';
import { HomePage } from './components/public/HomePage';
import { TrackDetailPage, TracksCatalogPage } from './components/public/TracksAndDetailPages';
import {
  BlueprintDocsPage,
  InstructorsPage,
  PoliciesPage,
  PricingWaitlistPage,
  VerifyCertificatePage,
} from './components/public/PublicSecondaryPages';
import { ActivateAccountPage, LoginPage } from './components/auth/AuthPages';
import { StudentPortal } from './components/student/StudentPortal';
import { StaffPortal } from './components/admin/StaffPortal';
import { ToastNotice } from './components/ui/primitives';

type AppMode = 'public' | 'student_portal' | 'staff_portal';

function AujPlatformApp() {
  const [snapshot, setSnapshot] = useState<PlatformSnapshot>(() => aujDemoService.createInitialState());
  const [mode, setMode] = useState<AppMode>('public');
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('home');
  const [routeParam, setRouteParam] = useState<string | undefined>(undefined);
  // Zero auth tokens stored in localStorage/sessionStorage (memory-only demo session)
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' | 'info' } | null>(null);

  const notify = (message: string, tone: 'success' | 'danger' | 'info' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const navigatePublic = (route: PublicRoute, param?: string) => {
    setMode('public');
    setPublicRoute(route);
    setRouteParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDemoLogin = (role: Role) => {
    const user = aujDemoService.getUserByDemoRole(snapshot, role);
    setCurrentUser(user);
    setMode(role === 'student' ? 'student_portal' : 'staff_portal');
    window.scrollTo({ top: 0 });
  };

  const handleOpenWorkspace = () => {
    if (!currentUser) {
      navigatePublic('login');
      return;
    }
    setMode(currentUser.role === 'student' ? 'student_portal' : 'staff_portal');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMode('public');
    setPublicRoute('home');
    notify('Session ended cleanly.', 'info');
  };

  const activeTrack =
    snapshot.tracks.find((tr) => tr.slug === routeParam) ?? snapshot.tracks[0];
  const activeTrackCohort = snapshot.cohorts.find((c) => c.trackId === activeTrack?.id);

  if (mode === 'student_portal' && currentUser) {
    return (
      <>
        <StudentPortal
          snapshot={snapshot}
          user={currentUser}
          onUpdateSnapshot={setSnapshot}
          onNotify={notify}
          onSwitchDemoRole={handleDemoLogin}
          onGoPublicHome={() => navigatePublic('home')}
          onLogout={handleLogout}
        />
        <ToastNotice message={toast?.message ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
      </>
    );
  }

  if (mode === 'staff_portal' && currentUser) {
    return (
      <>
        <StaffPortal
          snapshot={snapshot}
          user={currentUser}
          onUpdateSnapshot={setSnapshot}
          onNotify={notify}
          onSwitchDemoRole={handleDemoLogin}
          onGoPublicHome={() => navigatePublic('home')}
          onLogout={handleLogout}
        />
        <ToastNotice message={toast?.message ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <PublicLayout
        currentRoute={publicRoute}
        currentUser={currentUser}
        onNavigate={navigatePublic}
        onOpenWorkspace={handleOpenWorkspace}
      >
        {publicRoute === 'home' && (
          <HomePage
            tracks={snapshot.tracks}
            counter={aujDemoService.getPublicCounter(snapshot)}
            onNavigate={navigatePublic}
          />
        )}
        {publicRoute === 'tracks' && (
          <TracksCatalogPage
            tracks={snapshot.tracks}
            cohorts={snapshot.cohorts}
            onNavigate={navigatePublic}
          />
        )}
        {publicRoute === 'track-detail' && activeTrack && (
          <TrackDetailPage
            track={activeTrack}
            cohort={activeTrackCohort}
            onNavigate={navigatePublic}
          />
        )}
        {publicRoute === 'pricing' && (
          <PricingWaitlistPage
            tracks={snapshot.tracks}
            defaultTrackId={routeParam}
            onSubmitWaitlist={(input) => {
              const res = aujDemoService.submitWaitlistLead(snapshot, input);
              if (res.response.ok) {
                setSnapshot(res.snapshot);
                notify('Waitlist lead saved to demo session.');
                return true;
              }
              notify(res.response.error.message, 'danger');
              return false;
            }}
          />
        )}
        {publicRoute === 'instructors' && <InstructorsPage />}
        {publicRoute === 'verify' && (
          <VerifyCertificatePage
            onVerify={(q) => aujDemoService.verifyCertificatePublic(snapshot, q)}
          />
        )}
        {publicRoute === 'policies' && <PoliciesPage />}
        {publicRoute === 'blueprint' && <BlueprintDocsPage />}
        {publicRoute === 'login' && (
          <LoginPage onDemoLogin={handleDemoLogin} onNavigate={navigatePublic} />
        )}
        {publicRoute === 'activate' && (
          <ActivateAccountPage onActivated={() => handleDemoLogin('student')} />
        )}
      </PublicLayout>
      <ToastNotice message={toast?.message ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AujPlatformApp />
    </I18nProvider>
  );
}
