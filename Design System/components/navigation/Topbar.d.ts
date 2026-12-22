/** 36px sticky header. Deliberately minimal: identity on the right, the fire alarm control next to it. */
export interface TopbarProps {
  /** Shown as a text button linking to the profile view. */
  userName?: string;
  onProfile?: () => void;
  onLogout?: () => void;
  /** Fire alarm active: the bar turns `--el-color-danger` and the username turns white. */
  alarm?: boolean;
  /** Right-aligned slot before the username (the Fire Alarm button). */
  actions?: React.ReactNode;
  /** Optional left-aligned slot (the fire alarm banner). */
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export function Topbar(props: TopbarProps): JSX.Element;
