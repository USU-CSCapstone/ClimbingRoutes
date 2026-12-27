import { UnderlineTabs } from '@/ui/guide/controls';

export type ProfileTab = 'climbed' | 'saved' | 'scans';

const TABS: { key: ProfileTab; label: string }[] = [
  { key: 'saved', label: 'Saved' },
  { key: 'climbed', label: 'Climbed' },
  { key: 'scans', label: 'Scans' },
];

export function ProfileTabs({ value, counts, onChange, guest }: {
  value: ProfileTab;
  guest?: boolean;
  counts: Record<ProfileTab, number | undefined>;
  onChange: (tab: ProfileTab) => void;
}) {
  const items = TABS.filter((tab) => !guest || tab.key !== 'scans')
    .map(({ key, label }) => ({ key, label: counts[key] == null ? label : label + ' ' + counts[key] }));
  return <UnderlineTabs items={items} value={value} onPick={onChange} />;
}
