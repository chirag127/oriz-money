import {
  BookOpenIcon,
  LandmarkIcon,
  type LucideIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react';
import type { MoneyGroupId } from '@/lib/tools';

export const GROUP_ICONS: Readonly<Record<MoneyGroupId, LucideIcon>> = {
  tax: ReceiptTextIcon,
  invest: TrendingUpIcon,
  savings: PiggyBankIcon,
  loans: LandmarkIcon,
  wealth: WalletIcon,
  learn: BookOpenIcon,
};
