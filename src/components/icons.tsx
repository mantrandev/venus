import type { ReactNode, SVGProps } from "react";

const paths: Record<string, ReactNode> = {
  notes: (
    <>
      <path d="M3 2.5h7l3 3v8H3z" />
      <path d="M5.5 8h5M5.5 10.5h5" />
    </>
  ),
  star: <path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z" />,
  folder: <path d="M2 4.5h4l1.5 1.5H14v6.5H2z" />,
  trash: <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5" />,
  search: (
    <>
      <circle cx="7" cy="7" r="4.2" />
      <path d="M10.2 10.2L13.5 13.5" />
    </>
  ),
  plus: <path d="M8 3v10M3 8h10" />,
  moon: <path d="M13 9.5A5.5 5.5 0 016.5 3 5.5 5.5 0 1013 9.5z" />,
  sun: (
    <>
      <circle cx="8" cy="8" r="2.8" />
      <path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1" />
    </>
  ),
  pencil: <path d="M10.5 3l2.5 2.5L6 12.5H3.5V10z" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  chevron: <path d="M6 4l4 4-4 4" />,
  sidebar: (
    <>
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M6 3v10" />
    </>
  ),
  compose: (
    <>
      <path d="M7.5 3H4a1.5 1.5 0 00-1.5 1.5V12A1.5 1.5 0 004 13.5h7.5A1.5 1.5 0 0013 12V8.5" />
      <path d="M11.8 2.4l1.8 1.8L8.5 9.3l-2.2.4.4-2.2z" />
    </>
  ),
  back: <path d="M13 8H3M7 4L3 8l4 4" />,
  forward: <path d="M3 8h10M9 4l4 4-4 4" />,
  expand: <path d="M9.5 3H13v3.5M13 3L9 7M6.5 13H3V9.5M3 13l4-4" />,
  collapse: <path d="M13 6.5H9.5V3M9.5 6.5L13 3M3 9.5h3.5V13M6.5 9.5L3 13" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5V4A1.5 1.5 0 009 2.5H4A1.5 1.5 0 002.5 4v5A1.5 1.5 0 004 10.5h1.5" />
    </>
  ),
  check: <path d="M3 8.5l3.2 3.2L13 4.5" />,
  more: (
    <>
      <circle cx="8" cy="3.5" r="0.6" />
      <circle cx="8" cy="8" r="0.6" />
      <circle cx="8" cy="12.5" r="0.6" />
    </>
  ),
  sort: <path d="M5 3v10M5 13l-2.2-2.2M5 13l2.2-2.2M11 13V3M11 3L8.8 5.2M11 3l2.2 2.2" />,
  split: (
    <>
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M8 3v10" />
    </>
  ),
  template: (
    <>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
      <path d="M2.5 6h11M6.5 6v7.5" />
    </>
  ),
  eye: (
    <>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
      <circle cx="8" cy="8" r="2" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}
