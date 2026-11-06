import Image from "next/image";

export function ResumeSculpture() {
  return (
    <Image src="/resume/hero-ribbon-v2.png" alt="" width={1792} height={896} loading="eager" fetchPriority="high" className="size-full object-contain" />
  );
}
