import { cn } from "@/lib/utils";

interface AvatarProps {
  src?: string;
  alt?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  xs: "w-6 h-6", // 24px
  sm: "w-9 h-9", // 36px
  md: "w-10 h-10", // 40px
  lg: "w-11 h-11", // 44px
  xl: "w-[52px] h-[52px]", // 52px
};

export function Avatar({
  src,
  alt = "User avatar",
  size = "md",
  className,
}: AvatarProps) {
  return (
    <div
      className={cn(
        "rounded-full bg-light-green flex items-center justify-center flex-shrink-0",
        sizeClasses[size],
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <span className="text-primary-green font-semibold text-sm">
          {alt?.charAt(0)?.toUpperCase() || "U"}
        </span>
      )}
    </div>
  );
}
