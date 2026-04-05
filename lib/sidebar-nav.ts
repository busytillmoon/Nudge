export type SidebarDirectLink = {
  id: string;
  label: string;
  href: string;
  icon: string;
};

export const DOPAMYN_DIRECT_LINKS: SidebarDirectLink[] = [
  {
    id: "home",
    label: "Home",
    href: "/home",
    icon: "/icons/house.fill.svg",
  },
];
