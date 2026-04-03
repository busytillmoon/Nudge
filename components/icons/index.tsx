"use client";
import * as React from "react";
import * as Ph from "@phosphor-icons/react";

export type LucideProps = Omit<Ph.IconProps, "weight"> & { strokeWidth?: number; absoluteStrokeWidth?: boolean };
export type LucideIcon = React.ForwardRefExoticComponent<LucideProps & React.RefAttributes<SVGSVGElement>>;

const phosphorIcons = Ph as unknown as Record<string, React.ComponentType<Ph.IconProps>>;
const defaultCandidates = ["Circle", "DotOutline"] as const;
const FallbackIcon: React.FC<Ph.IconProps> = (props) => React.createElement("svg", props);
FallbackIcon.displayName = "FallbackIcon";

export const TagFillIcon = React.forwardRef<SVGSVGElement, LucideProps>(function TagFillIcon(
  { className, color = "currentColor", ...props },
  ref
) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 14.945 15.2226"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M7.67271 14.5103L13.8902 8.28239C14.3857 7.7869 14.4358 7.4911 14.4358 6.77775L14.4358 4.36907C14.4358 3.67108 14.2702 3.43076 13.7569 2.91635L12.3027 1.46324C11.7935 0.954032 11.5532 0.784423 10.8563 0.784423L8.44243 0.784423C7.72794 0.784423 7.44306 0.837869 6.94756 1.33451L0.713273 7.55724C-0.231002 8.50152-0.246618 9.50495 0.719621 10.4648L4.76511 14.5051C5.7302 15.4662 6.72843 15.4557 7.67271 14.5103ZM9.74192 6.06478C9.21989 6.06478 8.83116 5.66157 8.83116 5.15516C8.83116 4.64354 9.21989 4.2444 9.74192 4.2444C10.2587 4.2444 10.6527 4.64354 10.6527 5.15516C10.6527 5.66157 10.2587 6.06478 9.74192 6.06478Z"
        fill={color}
      />
    </svg>
  );
});

function resolveIcon(name: string): React.ComponentType<Ph.IconProps> {
  const aliasMap: Record<string, string> = {
  "Loader2": "SpinnerGap",
  "Loader2Icon": "SpinnerGap",
  "CircleAlert": "WarningCircle",
  "AlertCircle": "WarningCircle",
  "AlertTriangle": "WarningDiamond",
  "TriangleAlertIcon": "WarningDiamond",
  "CircleHelp": "Question",
  "CircleHelpIcon": "Question",
  "HelpCircle": "Question",
  "Info": "Info",
  "InfoIcon": "Info",
  "X": "X",
  "XIcon": "X",
  "XCircle": "XCircle",
  "XCircleIcon": "XCircle",
  "Check": "Check",
  "CheckIcon": "Check",
  "CheckCircle": "CheckCircle",
  "CheckCircle2": "CheckCircle",
  "CheckCircleIcon": "CheckCircle",
  "CheckCircle2Icon": "CheckCircle",
  "CircleCheck": "CheckCircle",
  "Plus": "Plus",
  "PlusIcon": "Plus",
  "Minus": "Minus",
  "MinusIcon": "Minus",
  "ChevronDown": "CaretDown",
  "ChevronDownIcon": "CaretDown",
  "ChevronUp": "CaretUp",
  "ChevronLeft": "CaretLeft",
  "ChevronLeftIcon": "CaretLeft",
  "ChevronRight": "CaretRight",
  "ChevronRightIcon": "CaretRight",
  "ChevronsUpDown": "CaretUpDown",
  "ChevronsUpDownIcon": "CaretUpDown",
  "ArrowUpDown": "ArrowsDownUp",
  "ArrowUpDownIcon": "ArrowsDownUp",
  "ArrowDownUpIcon": "ArrowsDownUp",
  "ArrowLeft": "ArrowLeft",
  "ArrowLeftIcon": "ArrowLeft",
  "ArrowRight": "ArrowRight",
  "ArrowRightIcon": "ArrowRight",
  "ArrowUp": "ArrowUp",
  "ArrowUpIcon": "ArrowUp",
  "ArrowDown": "ArrowDown",
  "ArrowDownIcon": "ArrowDown",
  "ArrowUpRight": "ArrowUpRight",
  "ArrowUpRightIcon": "ArrowUpRight",
  "ArrowDownRight": "ArrowDownRight",
  "ExternalLink": "ArrowSquareOut",
  "ExternalLinkIcon": "ArrowSquareOut",
  "Copy": "Copy",
  "CopyIcon": "Copy",
  "Download": "Download",
  "DownloadIcon": "Download",
  "Save": "FloppyDisk",
  "Trash2": "Trash",
  "Trash2Icon": "Trash",
  "EraserIcon": "Eraser",
  "Edit2": "PencilSimple",
  "Pencil": "PencilSimple",
  "PencilIcon": "PencilSimple",
  "SquarePenIcon": "PencilSimpleLine",
  "Search": "MagnifyingGlass",
  "SearchIcon": "MagnifyingGlass",
  "ListFilterIcon": "FunnelSimple",
  "SlidersHorizontal": "SlidersHorizontal",
  "SlidersHorizontalIcon": "SlidersHorizontal",
  "Settings": "Gear",
  "Settings2": "Sliders",
  "User": "User",
  "Users": "Users",
  "Users2": "UsersThree",
  "UsersRound": "UsersThree",
  "UsersRoundIcon": "UsersThree",
  "UserCheck": "UserCheck",
  "UserCheckIcon": "UserCheck",
  "UserPlus": "UserPlus",
  "UserRoundIcon": "UserCircle",
  "UserRoundPlusIcon": "UserCirclePlus",
  "CircleUser": "UserCircle",
  "MessageSquare": "ChatText",
  "MessageSquareIcon": "ChatText",
  "MessagesSquare": "Chats",
  "MessageCircle": "ChatCircleText",
  "MessageCircleIcon": "ChatCircleText",
  "MessageCircleReplyIcon": "ChatCircleDots",
  "Quote": "Quotes",
  "Send": "PaperPlaneTilt",
  "BellIcon": "Bell",
  "Menu": "List",
  "AlignJustifyIcon": "List",
  "Calendar": "Calendar",
  "CalendarIcon": "CalendarBlank",
  "Clock": "Clock",
  "ClockIcon": "Clock",
  "Timer": "Timer",
  "Globe": "GlobeHemisphereWest",
  "GlobeIcon": "GlobeHemisphereWest",
  "MapPin": "MapPin",
  "Lock": "Lock",
  "Shield": "Shield",
  "ShieldCheck": "ShieldCheck",
  "Sparkles": "Sparkle",
  "Star": "Star",
  "StarIcon": "Star",
  "Trophy": "Trophy",
  "PartyPopper": "Confetti",
  "Gift": "Gift",
  "Gem": "Diamond",
  "Crown": "CrownSimple",
  "CrownIcon": "CrownSimple",
  "Target": "Target",
  "TargetIcon": "Target",
  "Rocket": "RocketLaunch",
  "Zap": "Lightning",
  "Building2": "Buildings",
  "Building2Icon": "Buildings",
  "BuildingIcon": "BuildingOffice",
  "Landmark": "Bank",
  "Wallet": "Wallet",
  "Coins": "Coins",
  "DollarSign": "CurrencyDollarSimple",
  "DollarSignIcon": "CurrencyDollarSimple",
  "Banknote": "Money",
  "Link2": "Link",
  "LinkIcon": "Link",
  "Activity": "Activity",
  "BarChart": "ChartBar",
  "BarChart2": "ChartBarHorizontal",
  "BarChart3": "ChartBar",
  "ChartNoAxesColumnIncreasingIcon": "ChartLineUp",
  "TrendingUp": "TrendUp",
  "TrendingUpIcon": "TrendUp",
  "TrendingDown": "TrendDown",
  "Heart": "Heart",
  "HeartIcon": "Heart",
  "Eye": "Eye",
  "EyeIcon": "Eye",
  "EyeOffIcon": "EyeSlash",
  "Repeat": "Repeat",
  "Repeat2": "Repeat",
  "Repeat2Icon": "Repeat",
  "Share2": "ShareNetwork",
  "Folder": "Folder",
  "FolderPlus": "FolderPlus",
  "File": "File",
  "FileText": "FileText",
  "FileTextIcon": "FileText",
  "FileUp": "FileArrowUp",
  "Dot": "Dot",
  "DotIcon": "DotOutline",
  "Circle": "Circle",
  "CircleIcon": "Circle",
  "CircleDot": "DotOutline",
  "GripVertical": "DotsSixVertical",
  "MoreVertical": "DotsThreeVertical",
  "MoreHorizontal": "DotsThree",
  "PhoneCall": "PhoneCall",
  "Archive": "Archive",
  "Hourglass": "Hourglass",
  "HourglassIcon": "Hourglass",
  "Radio": "RadioButton",
  "RadioTower": "Broadcast",
  "Power": "Power",
  "Wifi": "WifiHigh",
  "Moon": "Moon",
  "Sun": "Sun",
  "PanelLeft": "SidebarSimple",
  "Filter": "Funnel",
  "FilterIcon": "Funnel",
  "FilterX": "FunnelX",
  "FilterXIcon": "FunnelX",
  "Columns3": "Columns",
  "Columns3Icon": "Columns",
  "Table2": "Table",
  "Table2Icon": "Table",
  "ListFilter": "FunnelSimple",
  "LayoutGrid": "SquaresFour",
  "LayoutGridIcon": "SquaresFour",
  "Layers": "Stack",
  "LayersIcon": "Stack",
  "Hash": "Hash",
  "AtSign": "At",
  "AtSignIcon": "At",
  "MailIcon": "Envelope",
  "Mail": "Envelope",
  "BellRing": "BellRinging",
  "BellRingIcon": "BellRinging",
  "Tag": "Tag",
  "TagIcon": "Tag",
  "Tags": "TagSimple",
  "TagsIcon": "TagSimple",
  "Bookmark": "BookmarkSimple",
  "BookmarkIcon": "BookmarkSimple",
  "FolderOpen": "FolderOpen",
  "FolderOpenIcon": "FolderOpen",
  "SquareCheck": "CheckSquare",
  "SquareCheckIcon": "CheckSquare",
  "CircleOff": "ProhibitInset",
  "Ban": "Prohibit",
  "BanIcon": "Prohibit",
  "Undo2": "ArrowCounterClockwise",
  "Redo2": "ArrowClockwise",
  "RotateCw": "ArrowClockwise",
  "RefreshCw": "ArrowsCounterClockwise",
  "RefreshCcw": "ArrowsCounterClockwise",
};
  const direct = phosphorIcons[name];
  if (direct) return direct;
  const stripped = name.endsWith("Icon") ? name.slice(0, -4) : name;
  if (phosphorIcons[stripped]) return phosphorIcons[stripped];
  const alias = aliasMap[name] ?? aliasMap[stripped];
  if (alias && phosphorIcons[alias]) return phosphorIcons[alias];
  for (const candidate of defaultCandidates) { const c = phosphorIcons[candidate]; if (c) return c; }
  return FallbackIcon;
}

function makeIcon(name: string): LucideIcon {
  const Icon = React.forwardRef<SVGSVGElement, LucideProps>(function IconCompat({ strokeWidth, size = 16, ...rest }, ref) {
    const Comp = resolveIcon(name);
    const weight = typeof strokeWidth === "number" && strokeWidth >= 2 ? "bold" : "regular";
    return <Comp ref={ref} size={size} weight={weight as Ph.IconProps["weight"]} {...rest} />;
  });
  Icon.displayName = `${name}IconCompat`;
  return Icon;
}

export const Activity = makeIcon("Activity");
export const AlertCircle = makeIcon("AlertCircle");
export const AlertTriangle = makeIcon("AlertTriangle");
export const AlignJustifyIcon = makeIcon("AlignJustifyIcon");
export const Archive = makeIcon("Archive");
export const ArrowDown = makeIcon("ArrowDown");
export const ArrowDownIcon = makeIcon("ArrowDownIcon");
export const ArrowDownRight = makeIcon("ArrowDownRight");
export const ArrowDownUpIcon = makeIcon("ArrowDownUpIcon");
export const ArrowLeft = makeIcon("ArrowLeft");
export const ArrowLeftIcon = makeIcon("ArrowLeftIcon");
export const ArrowRight = makeIcon("ArrowRight");
export const ArrowRightIcon = makeIcon("ArrowRightIcon");
export const ArrowUp = makeIcon("ArrowUp");
export const ArrowUpDown = makeIcon("ArrowUpDown");
export const ArrowUpDownIcon = makeIcon("ArrowUpDownIcon");
export const ArrowUpIcon = makeIcon("ArrowUpIcon");
export const ArrowUpRight = makeIcon("ArrowUpRight");
export const ArrowUpRightIcon = makeIcon("ArrowUpRightIcon");
export const Award = makeIcon("Award");
export const AwardIcon = makeIcon("AwardIcon");
export const BadgeCheckIcon = makeIcon("BadgeCheckIcon");
export const Banknote = makeIcon("Banknote");
export const BarChart = makeIcon("BarChart");
export const BarChart2 = makeIcon("BarChart2");
export const BarChart3 = makeIcon("BarChart3");
export const BellIcon = makeIcon("BellIcon");
export const BookIcon = makeIcon("BookIcon");
export const Bookmark = makeIcon("Bookmark");
export const BookmarkIcon = makeIcon("BookmarkIcon");
export const Bot = makeIcon("Bot");
export const BotIcon = makeIcon("BotIcon");
export const Brain = makeIcon("Brain");
export const BrainIcon = makeIcon("BrainIcon");
export const Briefcase = makeIcon("Briefcase");
export const BriefcaseIcon = makeIcon("BriefcaseIcon");
export const Building2 = makeIcon("Building2");
export const Building2Icon = makeIcon("Building2Icon");
export const BuildingIcon = makeIcon("BuildingIcon");
export const Calendar = makeIcon("Calendar");
export const CalendarIcon = makeIcon("CalendarIcon");
export const ChartNoAxesColumnIncreasingIcon = makeIcon("ChartNoAxesColumnIncreasingIcon");
export const Check = makeIcon("Check");
export const CheckCircle = makeIcon("CheckCircle");
export const CheckCircle2 = makeIcon("CheckCircle2");
export const CheckCircle2Icon = makeIcon("CheckCircle2Icon");
export const CheckCircleIcon = makeIcon("CheckCircleIcon");
export const CheckIcon = makeIcon("CheckIcon");
export const ChevronDown = makeIcon("ChevronDown");
export const ChevronDownIcon = makeIcon("ChevronDownIcon");
export const ChevronLeft = makeIcon("ChevronLeft");
export const ChevronLeftIcon = makeIcon("ChevronLeftIcon");
export const ChevronRight = makeIcon("ChevronRight");
export const ChevronRightIcon = makeIcon("ChevronRightIcon");
export const ChevronUp = makeIcon("ChevronUp");
export const ChevronsUpDown = makeIcon("ChevronsUpDown");
export const ChevronsUpDownIcon = makeIcon("ChevronsUpDownIcon");
export const Circle = makeIcon("Circle");
export const CircleAlert = makeIcon("CircleAlert");
export const CircleCheck = makeIcon("CircleCheck");
export const CircleDot = makeIcon("CircleDot");
export const CircleHelp = makeIcon("CircleHelp");
export const CircleHelpIcon = makeIcon("CircleHelpIcon");
export const CircleIcon = makeIcon("CircleIcon");
export const CircleUser = makeIcon("CircleUser");
export const Clock = makeIcon("Clock");
export const ClockIcon = makeIcon("ClockIcon");
export const CodeIcon = makeIcon("CodeIcon");
export const Coins = makeIcon("Coins");
export const Copy = makeIcon("Copy");
export const CopyIcon = makeIcon("CopyIcon");
export const CornerDownLeftIcon = makeIcon("CornerDownLeftIcon");
export const Crown = makeIcon("Crown");
export const CrownIcon = makeIcon("CrownIcon");
export const Dices = makeIcon("Dices");
export const DollarSign = makeIcon("DollarSign");
export const DollarSignIcon = makeIcon("DollarSignIcon");
export const Dot = makeIcon("Dot");
export const DotIcon = makeIcon("DotIcon");
export const Download = makeIcon("Download");
export const DownloadIcon = makeIcon("DownloadIcon");
export const Edit2 = makeIcon("Edit2");
export const EraserIcon = makeIcon("EraserIcon");
export const ExternalLink = makeIcon("ExternalLink");
export const ExternalLinkIcon = makeIcon("ExternalLinkIcon");
export const Eye = makeIcon("Eye");
export const EyeIcon = makeIcon("EyeIcon");
export const EyeOffIcon = makeIcon("EyeOffIcon");
export const File = makeIcon("File");
export const Files = makeIcon("Files");
export const FileText = makeIcon("FileText");
export const FileTextIcon = makeIcon("FileTextIcon");
export const FileUp = makeIcon("FileUp");
export const Folder = makeIcon("Folder");
export const FolderPlus = makeIcon("FolderPlus");
export const Frown = makeIcon("Frown");
export const Gem = makeIcon("Gem");
export const Gift = makeIcon("Gift");
export const Globe = makeIcon("Globe");
export const GlobeIcon = makeIcon("GlobeIcon");
export const Grid2x2Icon = makeIcon("Grid2x2Icon");
export const GripVertical = makeIcon("GripVertical");
export const Handshake = makeIcon("Handshake");
export const Hash = makeIcon("Hash");
export const HashIcon = TagFillIcon;
export const Heart = makeIcon("Heart");
export const HeartIcon = makeIcon("HeartIcon");
export const HelpCircle = makeIcon("HelpCircle");
export const Hourglass = makeIcon("Hourglass");
export const HourglassIcon = makeIcon("HourglassIcon");
export const ImageIcon = makeIcon("ImageIcon");
export const Info = makeIcon("Info");
export const InfoIcon = makeIcon("InfoIcon");
export const InstagramIcon = makeIcon("InstagramIcon");
export const Landmark = makeIcon("Landmark");
export const Lightbulb = makeIcon("Lightbulb");
export const Link2 = makeIcon("Link2");
export const LinkIcon = makeIcon("LinkIcon");
export const LinkedinIcon = makeIcon("LinkedinIcon");
export const ListChecks = makeIcon("ListChecks");
export const ListFilterIcon = makeIcon("ListFilterIcon");
export const Loader2 = makeIcon("Loader2");
export const Loader2Icon = makeIcon("Loader2Icon");
export const Lock = makeIcon("Lock");
export const LogOut = makeIcon("LogOut");
export const LogOutIcon = makeIcon("LogOutIcon");
export const MapPin = makeIcon("MapPin");
export const Megaphone = makeIcon("Megaphone");
export const Menu = makeIcon("Menu");
export const MessageCircle = makeIcon("MessageCircle");
export const MessageCircleIcon = makeIcon("MessageCircleIcon");
export const MessageCircleReplyIcon = makeIcon("MessageCircleReplyIcon");
export const MessageSquare = makeIcon("MessageSquare");
export const MessageSquareIcon = makeIcon("MessageSquareIcon");
export const MessagesSquare = makeIcon("MessagesSquare");
export const MicIcon = makeIcon("MicIcon");
export const Minus = makeIcon("Minus");
export const MinusIcon = makeIcon("MinusIcon");
export const Monitor = makeIcon("Monitor");
export const Moon = makeIcon("Moon");
export const MoreHorizontal = makeIcon("MoreHorizontal");
export const MoreVertical = makeIcon("MoreVertical");
export const Music2 = makeIcon("Music2");
export const Network = makeIcon("Network");
export const Paintbrush = makeIcon("Paintbrush");
export const PanelLeft = makeIcon("PanelLeft");
export const PaperclipIcon = makeIcon("PaperclipIcon");
export const PartyPopper = makeIcon("PartyPopper");
export const Pencil = makeIcon("Pencil");
export const PencilIcon = makeIcon("PencilIcon");
export const PhoneCall = makeIcon("PhoneCall");
export const Play = makeIcon("Play");
export const Plus = makeIcon("Plus");
export const PlusIcon = makeIcon("PlusIcon");
export const Power = makeIcon("Power");
export const PushPin = makeIcon("PushPin");
export const PushPinSlash = makeIcon("PushPinSlash");
export const Quote = makeIcon("Quote");
export const Radio = makeIcon("Radio");
export const RadioTower = makeIcon("RadioTower");
export const RefreshCcw = makeIcon("RefreshCcw");
export const RefreshCw = makeIcon("RefreshCw");
export const Repeat = makeIcon("Repeat");
export const Repeat2 = makeIcon("Repeat2");
export const Repeat2Icon = makeIcon("Repeat2Icon");
export const Rocket = makeIcon("Rocket");
export const RotateCcw = makeIcon("RotateCcw");
export const Save = makeIcon("Save");
export const Search = makeIcon("Search");
export const SearchIcon = makeIcon("SearchIcon");
export const Send = makeIcon("Send");
export const Settings = makeIcon("Settings");
export const Settings2 = makeIcon("Settings2");
export const Share2 = makeIcon("Share2");
export const Shield = makeIcon("Shield");
export const ShieldCheck = makeIcon("ShieldCheck");
export const SlidersHorizontal = makeIcon("SlidersHorizontal");
export const SlidersHorizontalIcon = makeIcon("SlidersHorizontalIcon");
export const Smartphone = makeIcon("Smartphone");
export const Sparkles = makeIcon("Sparkles");
export const Sprout = makeIcon("Sprout");
export const SquareIcon = makeIcon("SquareIcon");
export const SquarePenIcon = makeIcon("SquarePenIcon");
export const Star = makeIcon("Star");
export const StarIcon = makeIcon("StarIcon");
export const Sun = makeIcon("Sun");
export const Tag = makeIcon("Tag");
export const TagIcon = makeIcon("TagIcon");
export const Target = makeIcon("Target");
export const TargetIcon = makeIcon("TargetIcon");
export const Timer = makeIcon("Timer");
export const Trash2 = makeIcon("Trash2");
export const Trash2Icon = makeIcon("Trash2Icon");
export const TrendingDown = makeIcon("TrendingDown");
export const TrendingUp = makeIcon("TrendingUp");
export const TrendingUpIcon = makeIcon("TrendingUpIcon");
export const TriangleAlertIcon = makeIcon("TriangleAlertIcon");
export const Trophy = makeIcon("Trophy");
export const UploadCloud = makeIcon("UploadCloud");
export const User = makeIcon("User");
export const UserCheck = makeIcon("UserCheck");
export const UserCheckIcon = makeIcon("UserCheckIcon");
export const UserPlus = makeIcon("UserPlus");
export const UserRoundIcon = makeIcon("UserRoundIcon");
export const UserRoundPlusIcon = makeIcon("UserRoundPlusIcon");
export const Users = makeIcon("Users");
export const Users2 = makeIcon("Users2");
export const UsersIcon = makeIcon("UsersIcon");
export const UsersRound = makeIcon("UsersRound");
export const UsersRoundIcon = makeIcon("UsersRoundIcon");
export const Wallet = makeIcon("Wallet");
export const Wifi = makeIcon("Wifi");
export const WrenchIcon = makeIcon("WrenchIcon");
export const X = makeIcon("X");
export const XCircle = makeIcon("XCircle");
export const XCircleIcon = makeIcon("XCircleIcon");
export const XIcon = makeIcon("XIcon");
export const Youtube = makeIcon("Youtube");
export const YoutubeIcon = makeIcon("YoutubeIcon");
export const Zap = makeIcon("Zap");
export const Filter = makeIcon("Filter");
export const FilterIcon = makeIcon("FilterIcon");
export const FilterX = makeIcon("FilterX");
export const FilterXIcon = makeIcon("FilterXIcon");
export const AtSign = makeIcon("AtSign");
export const AtSignIcon = makeIcon("AtSignIcon");
export const MailIcon = makeIcon("MailIcon");
export const Mail = makeIcon("Mail");
export const BellRing = makeIcon("BellRing");
export const BellRingIcon = makeIcon("BellRingIcon");
export const FolderOpen = makeIcon("FolderOpen");
export const FolderOpenIcon = makeIcon("FolderOpenIcon");
export const LayoutGrid = makeIcon("LayoutGrid");
export const Layers = makeIcon("Layers");
export const LayersIcon = makeIcon("LayersIcon");
export const Ban = makeIcon("Ban");
export const Undo2 = makeIcon("Undo2");
export const Redo2 = makeIcon("Redo2");
