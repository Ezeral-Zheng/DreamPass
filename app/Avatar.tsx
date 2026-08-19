/* eslint-disable @next/next/no-img-element */
type AvatarProps = { value?: string | null; className?: string };

export const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=320&h=320&fit=crop&crop=faces&auto=format&q=88";

export default function Avatar({ value, className = "" }: AvatarProps) {
  const source = value?.startsWith("http") ? value : DEFAULT_AVATAR;
  return <img className={`avatar-image ${className}`} src={source} alt="" />;
}
