"use client";

interface LoaderProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  wrapperClassName?: string;
}

const sizes = {
  sm: {
    outer: "w-5 h-5 border-[1.5px]",
    inner: "w-3 h-3 border-[1.5px]",
    wrapper: "h-10",
  },
  md: {
    outer: "w-8 h-8 border-2",
    inner: "w-4 h-4 border-2",
    wrapper: "h-32",
  },
  lg: {
    outer: "w-12 h-12 border-[2.5px]",
    inner: "w-6 h-6 border-[2.5px]",
    wrapper: "h-48",
  },
};

export default function Loader({ size = "md", className = "", wrapperClassName = "" }: LoaderProps) {
  const { outer, inner, wrapper } = sizes[size];

  return (
    <div className={`flex items-center justify-center ${wrapper} ${wrapperClassName}`}>
      <div className={`relative flex items-center justify-center ${className}`}>
        <span className={`absolute rounded-full border-border border-t-primary animate-spin ${outer}`} />
        <span
          className={`absolute rounded-full border-border border-b-primary animate-[spin_1.5s_linear_infinite_reverse] ${inner}`}
        />
      </div>
    </div>
  );
}
