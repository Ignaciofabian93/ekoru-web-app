import {
  Bell,
  BellRing,
  Building2,
  CalendarClock,
  EyeOff,
  FileText,
  Flag,
  Gem,
  Handshake,
  Globe,
  Heart,
  KeyRound,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  PackagePlus,
  Wallet,
  Phone,
  Receipt,
  Pin,
  Repeat2,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserRoundPen,
  type LucideIcon,
} from "lucide-react";

import { FEATURES } from "@/constants/features";
import type { AccountKind } from "@/store/useAuthStore";
import type { Seller } from "@/types/user";

/**
 * Config-driven settings pattern.
 *
 * The whole settings screen is described by data: each item is either a
 * `toggle` (bound to a boolean `SellerPreferences` field) or an `action`
 * (a button, e.g. deactivate/delete). `available: false` renders the item
 * disabled with a "Proximamente" (coming soon) chip — flip it to `true` to
 * ship the feature. Add a new preference by adding one entry (and the matching
 * field on the SellerPreferences table). Reuse this shape for other option
 * screens.
 */
export type PreferenceField =
  | "enableEmailNotifications"
  | "enablePushNotifications"
  | "showMySocials"
  | "showMyAddress"
  | "enableTwoFactorAuth"
  | "enableLoginAlerts";

/** The persisted preference fields, in one place (for state + dirty checks). */
export const PREFERENCE_FIELDS: PreferenceField[] = [
  "enableEmailNotifications",
  "enablePushNotifications",
  "showMySocials",
  "showMyAddress",
  "enableTwoFactorAuth",
  "enableLoginAlerts",
];

export type SettingToggleItem = {
  kind: "toggle";
  field: PreferenceField;
  label: string;
  description: string;
  icon: LucideIcon;
  available: boolean;
};

export type SettingActionItem = {
  kind: "action";
  action: "deactivate" | "delete";
  label: string;
  description: string;
  icon: LucideIcon;
  available: boolean;
  danger?: boolean;
};

export type SettingItem = SettingToggleItem | SettingActionItem;

export type SettingsSection = {
  key: string;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: "default" | "primary" | "success" | "warning" | "danger";
  items: SettingItem[];
};

export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    key: "notifications",
    label: "settings.notifications",
    subtitle: "settings.notificationsSubtitle",
    tone: "primary",
    icon: Bell,
    items: [
      {
        kind: "toggle",
        field: "enableEmailNotifications",
        label: "settings.emailNotifications",
        description: "settings.emailNotificationsDescription",
        icon: Mail,
        available: true,
      },
      // Push notifications are mobile-only (Expo), so the web shows no row for
      // them; the preference still round-trips untouched (WEB-13).
    ],
  },
  {
    key: "privacy",
    label: "settings.privacy",
    tone: "default",
    subtitle: "settings.privacySubtitle",
    icon: Shield,
    items: [
      {
        kind: "toggle",
        field: "showMySocials",
        label: "settings.showMySocials",
        description: "settings.showMySocialsDescription",
        icon: Globe,
        available: true,
      },
      {
        kind: "toggle",
        field: "showMyAddress",
        label: "settings.showMyAddress",
        description: "settings.showMyAddressDescription",
        icon: MapPin,
        available: true,
      },
    ],
  },
  {
    key: "security",
    label: "settings.security",
    subtitle: "settings.securitySubtitle",
    icon: ShieldCheck,
    tone: "success",
    items: [
      // Each sign-in then asks for a code sent to the account's email (WEB-20).
      {
        kind: "toggle",
        field: "enableTwoFactorAuth",
        label: "settings.twoFactor",
        description: "settings.twoFactorDescription",
        icon: KeyRound,
        available: true,
      },
      {
        kind: "toggle",
        field: "enableLoginAlerts",
        label: "settings.loginAlerts",
        description: "settings.loginAlertsDescription",
        icon: BellRing,
        available: true,
      },
    ],
  },
  {
    key: "danger",
    label: "settings.dangerZone",
    subtitle: "settings.dangerZoneSubtitle",
    icon: Trash2,
    tone: "danger",
    items: [
      {
        kind: "action",
        action: "deactivate",
        label: "settings.deactivateAccount",
        description: "settings.deactivateAccountDescription",
        icon: EyeOff,
        available: true,
      },
      {
        kind: "action",
        action: "delete",
        label: "settings.deleteAccount",
        description: "settings.deleteAccountDescription",
        icon: Trash2,
        available: true,
        danger: true,
      },
    ],
  },
];

/**
 * Config-driven account card — the drawer's link pattern, on the profile.
 *
 * Every item is a plain link: a route (without the `/[lang]` prefix), a
 * dictionary key, an icon, and `available`. Setting `available: false` renders
 * the row inert with a "Proximamente" chip instead of navigating, so a page
 * that hasn't shipped never becomes a dead link.
 */
export type ProfileMenuField =
  | "editProfile"
  | "changePassword"
  | "orderHistory"
  | "sales"
  | "servicesProvided"
  | "quotesReceived"
  | "payouts"
  | "messages"
  | "exchanges"
  | "favorites"
  | "environmentalImpact"
  | "subscription"
  | "settings";

export const PROFILE_MENU_FIELDS: ProfileMenuField[] = [
  "editProfile",
  "changePassword",
  "orderHistory",
  "sales",
  "servicesProvided",
  "quotesReceived",
  "payouts",
  "messages",
  "exchanges",
  "favorites",
  "environmentalImpact",
  "subscription",
  "settings",
];

export type ProfileMenuItem = {
  route: string;
  label: string;
  icon: LucideIcon;
  available: boolean;
  /** The accounts that see the item; every account when omitted. */
  accounts?: AccountKind[];
};

const BUSINESSES: AccountKind[] = ["RETAIL", "SERVICES", "MIXED"];
/** Businesses that sell in a store, so they receive orders. */
const SELLS_PRODUCTS: AccountKind[] = ["RETAIL", "MIXED"];
/** Businesses that offer services, so they receive bookings and quotes. */
const PROVIDES_SERVICES: AccountKind[] = ["SERVICES", "MIXED"];

/** Whether an account sees a menu item. Nothing account-specific before the session loads. */
export function isMenuItemFor(
  item: { accounts?: AccountKind[] },
  kind: AccountKind | null,
) {
  return !item.accounts || (kind !== null && item.accounts.includes(kind));
}

export type ProfileMenuSection = {
  key: string;
  label: string;
  description: string;
  items: ProfileMenuItem[];
};

export const PROFILE_MENU_SECTIONS: ProfileMenuSection[] = [
  {
    key: "account",
    label: "account.title",
    description: "account.subtitle",
    items: [
      {
        route: "/profile/edit-profile",
        label: "account.editProfile",
        icon: UserRoundPen,
        available: true,
      },
      {
        route: "/profile/change-password",
        label: "account.changePassword",
        icon: KeyRound,
        available: true,
      },
      // Orders exist only once checkout is on, so both sides of them (what
      // you bought, what you sold) follow the cart switch (WEB-1, WEB-3).
      {
        route: "/profile/orders",
        label: "account.orderHistory",
        icon: PackagePlus,
        available: FEATURES.cart.available,
      },
      {
        route: "/profile/sales",
        label: "account.sales",
        icon: Receipt,
        available: FEATURES.cart.available,
        accounts: SELLS_PRODUCTS,
      },
      // A provider's side of bookings and quotes. Persons and stores book and
      // ask for quotes as clients only, through the two rows below.
      {
        route: "/profile/bookings?tab=received",
        label: "account.servicesProvided",
        icon: Handshake,
        available: FEATURES.serviceBooking.available,
        accounts: PROVIDES_SERVICES,
      },
      {
        route: "/profile/quotes?tab=received",
        label: "account.quotesReceived",
        icon: FileText,
        available: FEATURES.serviceQuotes.available,
        accounts: PROVIDES_SERVICES,
      },
      // Free for every approved business: where buyers' payments land (WEB-2).
      {
        route: "/profile/payments",
        label: "account.payouts",
        icon: Wallet,
        available: true,
        accounts: BUSINESSES,
      },
      {
        route: "/profile/messages",
        label: "account.messages",
        icon: MessageCircle,
        available: true,
      },
      // Exchanges trade marketplace items, which only persons publish.
      {
        route: "/profile/exchanges",
        label: "account.exchanges",
        icon: Repeat2,
        available: true,
        accounts: ["PERSON"],
      },
      // Nothing can be booked or quoted while those capabilities are off, so
      // these two inboxes are guaranteed empty — they follow the same switch
      // that brings the requests back. See `constants/features.ts`.
      {
        route: "/profile/bookings?tab=made",
        label: "account.bookings",
        icon: CalendarClock,
        available: FEATURES.serviceBooking.available,
      },
      {
        route: "/profile/quotes",
        label: "account.quotes",
        icon: FileText,
        available: FEATURES.serviceQuotes.available,
      },
      {
        route: "/profile/favorites",
        label: "account.favorites",
        icon: Heart,
        available: true,
      },
      {
        route: "/profile/environmental-impact",
        label: "account.environmentalImpact",
        icon: Leaf,
        available: true,
      },
      {
        route: "/profile/subscription",
        label: "account.subscription",
        icon: Gem,
        // On since 2026-11-02 (WEB-12). A plan without a price for the
        // seller's country shows as unavailable and can't be bought.
        available: true,
      },
      {
        route: "/profile/settings",
        label: "account.settings",
        icon: Settings,
        available: true,
      },
    ],
  },
];

/**
 * Config-driven details card. Same section/item shape as the account links,
 * minus the interaction: these rows only read. Each item pulls its own value
 * off the seller, so the component stays a renderer and adding a field is one
 * entry plus its label in the three locales.
 */
export type ProfileDetailField =
  | "phone"
  | "address"
  | "county"
  | "city"
  | "region"
  | "country";

export const PROFILE_DETAIL_FIELDS: ProfileDetailField[] = [
  "phone",
  "address",
  "county",
  "city",
  "region",
  "country",
];

export type ProfileDetailItem = {
  field: ProfileDetailField;
  label: string;
  icon: LucideIcon;
  /** Reads the displayed value. Missing values render as an em dash. */
  value: (seller: Seller | null | undefined) => string | null | undefined;
};

export type ProfileDetailSection = {
  key: string;
  label: string;
  description: string;
  items: ProfileDetailItem[];
};

export const PROFILE_DETAIL_SECTIONS: ProfileDetailSection[] = [
  {
    key: "details",
    label: "details.title",
    description: "details.subtitle",
    items: [
      {
        field: "phone",
        label: "details.phone",
        icon: Phone,
        // Stored with its `+` already (see useEditProfile), so it is shown as-is.
        value: (seller) => seller?.phone,
      },
      {
        field: "address",
        label: "details.address",
        icon: MapPin,
        value: (seller) => seller?.address,
      },
      {
        field: "county",
        label: "details.county",
        icon: Pin,
        value: (seller) => seller?.county?.county,
      },
      {
        field: "city",
        label: "details.city",
        icon: Building2,
        value: (seller) => seller?.city?.city,
      },
      {
        field: "region",
        label: "details.region",
        icon: Flag,
        value: (seller) => seller?.region?.region,
      },
      {
        field: "country",
        label: "details.country",
        icon: Globe,
        value: (seller) => seller?.country?.country,
      },
    ],
  },
];
