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
  book: (
    <>
      <path d="M3.5 12V3.5A1 1 0 014.5 2.5h8v8.5H5a1.5 1.5 0 00-1.5 1.5A1.5 1.5 0 005 14h7.5" />
    </>
  ),
  inbox: (
    <>
      <path d="M2.5 9l1.8-5.5h7.4L13.5 9v4h-11z" />
      <path d="M2.5 9H6l.7 1.5h2.6L10 9h3.5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="5" width="12" height="8" rx="1.5" />
      <path d="M6 5V3.5h4V5M2 9h12" />
    </>
  ),
  cube: (
    <>
      <path d="M8 2l5.5 3v6L8 14l-5.5-3V5z" />
      <path d="M2.5 5L8 8l5.5-3M8 8v6" />
    </>
  ),
  journal: (
    <>
      <rect x="4" y="2.5" width="9" height="11" rx="1" />
      <path d="M2.5 5h3M2.5 8h3M2.5 11h3M7.5 5.5h3" />
    </>
  ),
  cap: (
    <>
      <path d="M1.5 6.5L8 3.5l6.5 3L8 9.5z" />
      <path d="M4.5 8v3c0 1 1.6 2 3.5 2s3.5-1 3.5-2V8M14.5 6.5V10" />
    </>
  ),
  rss: (
    <>
      <path d="M3 7.5A5.5 5.5 0 018.5 13M3 3.5a9.5 9.5 0 019.5 9.5" />
      <circle cx="3.8" cy="12.2" r="0.6" />
    </>
  ),
  bookmark: <path d="M4 2.5h8v11l-4-3-4 3z" />,
  users: (
    <>
      <circle cx="6" cy="5.5" r="2.2" />
      <path d="M2 13c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8M10.5 3.4a2.2 2.2 0 010 4.2M12 9.5c1.3.5 2 1.8 2 3.5" />
    </>
  ),
  library: (
    <>
      <path d="M3 2.5v11M6 2.5v11" />
      <path d="M8.6 3.4l2.4-.7 3 10.6-2.4.7z" />
    </>
  ),
  code: <path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3l-2 10" />,
  bulb: (
    <>
      <path d="M6 12h4M6.5 14h3" />
      <path d="M5.5 10c-1.2-.9-2-2.2-2-3.7a4.5 4.5 0 019 0c0 1.5-.8 2.8-2 3.7z" />
    </>
  ),
  heart: <path d="M8 13.5C5 11.5 2 9.3 2 6.2A3 3 0 018 4.8a3 3 0 016 1.4c0 3.1-3 5.3-6 7.3z" />,
  flag: <path d="M3.5 14V2.5M3.5 3h8.5l-2 3 2 3H3.5" />,
  home: <path d="M2.5 7.5L8 3l5.5 4.5M4 6.5v7h3v-4h2v4h3v-7" />,
  globe: (
    <>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M2.2 8h11.6M8 2.2c-3 3.3-3 8.3 0 11.6M8 2.2c3 3.3 3 8.3 0 11.6" />
    </>
  ),
  music: (
    <>
      <path d="M6 12V3.5l7-1.5v8.5" />
      <circle cx="4.5" cy="12" r="1.5" />
      <circle cx="11.5" cy="10.5" r="1.5" />
    </>
  ),
  camera: (
    <>
      <path d="M2 5.5h3l1-1.5h4l1 1.5h3V13H2z" />
      <circle cx="8" cy="9" r="2.3" />
    </>
  ),
  flask: <path d="M6 2.5h4M6.5 2.5v4L3 13.5h10L9.5 6.5v-4M4.5 10.5h7" />,
  calendar: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </>
  ),
  chart: <path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V7" />,
  tag: (
    <>
      <path d="M2.5 2.5h5l6 6-5 5-6-6z" />
      <circle cx="5.3" cy="5.3" r="0.8" />
    </>
  ),
  archive: (
    <>
      <rect x="2" y="3" width="12" height="3" rx="0.8" />
      <path d="M3 6v7.5h10V6M6.5 8.5h3" />
    </>
  ),
  coffee: (
    <>
      <path d="M3 6h8v4a3 3 0 01-3 3H6a3 3 0 01-3-3z" />
      <path d="M11 7h1.2a1.6 1.6 0 010 3.2H11M5.5 2.5V4M8 2.5V4" />
    </>
  ),
  rocket: (
    <>
      <path d="M9.5 2.5c2 0 4 1 4 1s1 2 0 4.5L9 12.5 3.5 7z" />
      <path d="M5.5 9L3 8.5 4.5 6M7 10.5l.5 2.5L10 11.5" />
      <circle cx="10.3" cy="5.7" r="1" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export const notebookIcons: IconName[] = [
  "folder", "book", "inbox", "briefcase", "cube", "journal", "cap",
  "rss", "bookmark", "users", "library", "code", "bulb", "heart",
  "star", "flag", "home", "globe", "music", "camera", "flask",
  "calendar", "chart", "tag", "archive", "coffee", "rocket", "pencil",
];

export function notebookIcon(nb: { icon: string | null } | undefined): IconName {
  return nb?.icon && notebookIcons.includes(nb.icon) ? nb.icon : "folder";
}

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}
