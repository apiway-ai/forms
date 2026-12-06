import { ClipboardList } from "lucide-react";

import type { NavItem } from "@/apiway-kit/design-system";
import { t } from "@/lib/i18n";

/** The app's sections — one rail item each. Add a section here when you add a page. */
export const NAV: NavItem[] = [{ key: "home", label: t("Forms"), href: "/", icon: <ClipboardList size={20} strokeWidth={1.75} /> }];
