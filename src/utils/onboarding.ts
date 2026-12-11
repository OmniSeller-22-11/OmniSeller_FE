export type OnboardingStep = 'plan' | 'connect' | 'health' | 'done';

const RESUMABLE: ReadonlyArray<string> = ['plan', 'connect', 'health'];

export function onboardingResumePath(workspace: { role?: string | null; onboardingStep?: string | null } | null): string | null {
  if (!workspace || workspace.role !== 'owner' || !workspace.onboardingStep) return null;
  return RESUMABLE.includes(workspace.onboardingStep) ? `/onboarding/${workspace.onboardingStep}` : null;
}
