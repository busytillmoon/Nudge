export type SidebarDirectLink = {
  id: string;
  label: string;
  href: string;
  icon: string;
};

export const DOPAMYN_DIRECT_LINKS: SidebarDirectLink[] = [
  {
    id: "new-agent",
    label: "New Session",
    href: "/agents?newAgent=1",
    icon: "/icons/dopamyn-sidebar-11.svg",
  },
];
