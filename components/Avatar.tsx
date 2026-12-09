type Props = { user: { name: string; image: string | null }; size?: number };

export function Avatar({ user, size = 32 }: Props) {
  const style = { width: size, height: size };
  if (user.image) {
    return (
      // Google のアイコンは Referer 付きだと 403 になることがあるので no-referrer
      <img
        src={user.image}
        alt=""
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full bg-grid object-cover"
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-bold text-accent"
      style={{ ...style, fontSize: size * 0.45 }}
    >
      {user.name.slice(0, 1)}
    </span>
  );
}
