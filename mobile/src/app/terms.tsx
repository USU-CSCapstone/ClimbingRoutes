import { DocPage, TERMS } from '@/ui/settings/legal';

/** /terms: the terms of using the app, and the climbing-safety note. Open to everyone, signed in or not. */
export default function TermsScreen() {
  return <DocPage doc={TERMS} />;
}
