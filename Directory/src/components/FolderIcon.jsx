/** Outlined folder in the shape of the Apple folder: rounded body, tab on the left, front flap. */
export default function FolderIcon({ size = 40, className = 'folder-icon' }) {
  return (
    <svg className={className} width={size} height={size * 0.8} viewBox="0 0 50 40" fill="none" stroke="currentColor"
      strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {/* back panel with the tab */}
      <path d="M3.5 33V7.5a3 3 0 0 1 3-3h11.2a3 3 0 0 1 2.2.95l2.7 2.9a3 3 0 0 0 2.2.95H43.5a3 3 0 0 1 3 3V33a3 3 0 0 1-3 3h-37a3 3 0 0 1-3-3Z" />
      {/* front flap */}
      <path d="M3.5 15.5a3 3 0 0 1 3-3h37a3 3 0 0 1 3 3" />
    </svg>
  );
}

/** Folder outline with the proportions of the macOS folder (278 x 218): tab top-left, back panel, front flap. */
export function FolderShape({ dashed = false }) {
  const dash = dashed ? '4 3' : undefined;
  return (
    <svg className="folder-shape" viewBox="0 0 100 78.4" preserveAspectRatio="none" aria-hidden="true">
      <path vectorEffect="non-scaling-stroke" strokeDasharray={dash}
        d="M0.5 4Q0.5 0.5 4 0.5H33Q35.5 0.5 37 2.6L39.4 5.9Q40.9 7.9 43.4 7.9H96Q99.5 7.9 99.5 11.4V74.4Q99.5 77.9 96 77.9H4Q0.5 77.9 0.5 74.4Z" />
      <path vectorEffect="non-scaling-stroke" strokeDasharray={dash}
        d="M0.5 16.4Q0.5 12.9 4 12.9H96Q99.5 12.9 99.5 16.4" />
    </svg>
  );
}
