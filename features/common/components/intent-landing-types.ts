import type {
  FormEvent,
  ReactNode,
  Ref,
  TextareaHTMLAttributes,
} from "react";

export type IntentCategory = {
  id: string;
  label: string;
};

export type IntentCardItem = {
  id: string;
  categoryId: string;
};

export type IntentHeroConfig = {
  icon?: ReactNode;
  heading: ReactNode;
  subheading?: ReactNode;
};

export type IntentInputAreaProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  placeholder: string;
  isBusy: boolean;
  textareaRef?: Ref<HTMLTextAreaElement>;
  textareaProps?: Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    "value" | "onChange" | "placeholder" | "disabled" | "ref"
  >;
  renderToolbar: () => ReactNode;
  renderStatus?: () => ReactNode;
};

export type IntentLandingProps<T extends IntentCardItem> = {
  hero: IntentHeroConfig;

  categories: readonly IntentCategory[];
  activeCategoryId: string;
  onCategoryChange: (id: string) => void;
  disableTabs?: boolean;

  visibleCards: readonly T[];
  renderCard: (card: T, index: number) => ReactNode;
  gridClassName?: string;
  aboveGrid?: ReactNode;
  gridSectionRef?: Ref<HTMLDivElement>;

  inputArea?: IntentInputAreaProps;
  quickLinks?: ReactNode;
  disclaimer?: ReactNode;

  tabVariant?: "compact" | "pill";
  layout?: "centered" | "spread";
  showDecoBlurs?: boolean;
  className?: string;
};
