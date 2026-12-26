import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ALL_WORKSPACE_ITEMS } from '../config/navigation.ts';
import { PublicLayout } from '../components/layout/PublicLayout.tsx';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout.tsx';
import { ProtectedRoute } from '../components/auth/ProtectedRoute.tsx';
import { LandingPage } from '../pages/LandingPage.tsx';
import { AboutPage } from '../pages/AboutPage.tsx';
import { FeaturesPage } from '../pages/FeaturesPage.tsx';
import { PricingPage } from '../pages/PricingPage.tsx';
import { ContactPage } from '../pages/ContactPage.tsx';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage.tsx';
import { TermsPage } from '../pages/TermsPage.tsx';
import { LoginPage } from '../pages/auth/LoginPage.tsx';
import { RegisterPage } from '../pages/auth/RegisterPage.tsx';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage.tsx';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage.tsx';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage.tsx';
import { ProfilePage } from '../pages/ProfilePage.tsx';
import { SettingsPage } from '../pages/SettingsPage.tsx';
import { DashboardPage } from '../pages/DashboardPage.tsx';
import { ProjectsPage } from '../pages/ProjectsPage.tsx';
import { ProjectWorkspacePage } from '../pages/ProjectWorkspacePage.tsx';
import { LiteratureDiscoveryPage } from '../pages/LiteratureDiscoveryPage.tsx';
import { ReferencesPage } from '../pages/ReferencesPage.tsx';
import { ResearchGapPage } from '../pages/ResearchGapPage.tsx';
import { MethodologyAssistantPage } from '../pages/MethodologyAssistantPage.tsx';
import { LiteratureReviewPage } from '../pages/LiteratureReviewPage.tsx';
import { WritingStudioPage } from '../pages/WritingStudioPage.tsx';
import { DocumentsPage } from '../pages/DocumentsPage.tsx';
import { WritingAssistantPage } from '../pages/WritingAssistantPage.tsx';
import { JournalFinderPage } from '../pages/JournalFinderPage.tsx';
import { ManuscriptCheckerPage } from '../pages/ManuscriptCheckerPage.tsx';
import { AiAssistantPage } from '../pages/AiAssistantPage.tsx';
import { NotificationsPage } from '../pages/NotificationsPage.tsx';
import { AdminDashboardPage } from '../pages/AdminDashboardPage.tsx';
import { WorkspaceOverviewPage } from '../pages/WorkspaceOverviewPage.tsx';
import { ModuleFoundationPage } from '../pages/ModuleFoundationPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function AppRouter() {
  const moduleRoutes = ALL_WORKSPACE_ITEMS.filter(
    (item) =>
      item.path !== '/dashboard' &&
      item.path !== '/projects' &&
      item.path !== '/literature' &&
      item.path !== '/references' &&
      item.path !== '/research-gap' &&
      item.path !== '/methodology' &&
      item.path !== '/literature-review' &&
      item.path !== '/writing-studio' &&
      item.path !== '/documents' &&
      item.path !== '/writing-assistant' &&
      item.path !== '/journal-finder' &&
      item.path !== '/manuscript-checker' &&
      item.path !== '/ai-assistant' &&
      item.path !== '/notifications' &&
      item.path !== '/admin' &&
      item.path !== '/settings' &&
      item.path !== '/workspace' &&
      item.path !== '/workspace/discover' &&
      item.path !== '/workspace/library' &&
      item.path !== '/workspace/settings',
  );

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Public website routes */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <LandingPage />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <AboutPage />
            </PublicLayout>
          }
        />
        <Route
          path="/features"
          element={
            <PublicLayout>
              <FeaturesPage />
            </PublicLayout>
          }
        />
        <Route
          path="/pricing"
          element={
            <PublicLayout>
              <PricingPage />
            </PublicLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <PublicLayout>
              <ContactPage />
            </PublicLayout>
          }
        />
        <Route
          path="/privacy"
          element={
            <PublicLayout>
              <PrivacyPolicyPage />
            </PublicLayout>
          }
        />
        <Route
          path="/terms"
          element={
            <PublicLayout>
              <TermsPage />
            </PublicLayout>
          }
        />

        {/* Authentication routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Protected user account routes */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ProfilePage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <SettingsPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />

        {/* Protected workspace routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <DashboardPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ProjectsPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:id"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ProjectWorkspacePage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/literature"
          element={
            <WorkspaceLayout>
              <LiteratureDiscoveryPage />
            </WorkspaceLayout>
          }
        />
        <Route
          path="/references"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ReferencesPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/research-gap"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ResearchGapPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/methodology"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <MethodologyAssistantPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/literature-review"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <LiteratureReviewPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/writing-studio"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <WritingStudioPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <DocumentsPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/writing-assistant"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <WritingAssistantPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/journal-finder"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <JournalFinderPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/manuscript-checker"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <ManuscriptCheckerPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-assistant"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <AiAssistantPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <NotificationsPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <AdminDashboardPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workspace"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <WorkspaceOverviewPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workspace/discover"
          element={<Navigate to="/research-gap" replace />}
        />
        <Route
          path="/workspace/library"
          element={<Navigate to="/references" replace />}
        />
        <Route
          path="/workspace/settings"
          element={
            <ProtectedRoute>
              <WorkspaceLayout>
                <SettingsPage />
              </WorkspaceLayout>
            </ProtectedRoute>
          }
        />

        {moduleRoutes.map((item) => (
          <Route
            key={item.id}
            path={item.path}
            element={
              <ProtectedRoute>
                <WorkspaceLayout>
                  <ModuleFoundationPage item={item} />
                </WorkspaceLayout>
              </ProtectedRoute>
            }
          />
        ))}

        <Route
          path="*"
          element={
            <PublicLayout>
              <NotFoundPage />
            </PublicLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
