import Link from "next/link";

type MaterialViewerProps = {
  title: string;
  materialType: string;
  mimeType: string;
  contentUrl: string;
};

export function MaterialViewer({
  title,
  materialType,
  mimeType,
  contentUrl,
}: MaterialViewerProps) {
  if (materialType === "VIDEO" || mimeType.startsWith("video/")) {
    return (
      <video
        controls
        playsInline
        className="aspect-video w-full rounded-2xl border border-white/10 bg-black"
        src={contentUrl}
      >
        Your browser does not support video playback.
      </video>
    );
  }

  if (materialType === "AUDIO" || mimeType.startsWith("audio/")) {
    return <audio controls className="w-full" src={contentUrl} />;
  }

  if (
    materialType === "PDF" ||
    materialType === "DOCUMENT" ||
    materialType === "SLIDES" ||
    mimeType === "application/pdf" ||
    mimeType.startsWith("application/vnd.google-apps")
  ) {
    return (
      <iframe
        title={title}
        src={contentUrl}
        className="h-[70vh] w-full rounded-2xl border border-white/10 bg-white"
      />
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-8 text-center">
      <p className="mb-4 text-sm text-slate-300">
        This file type is protected and available via the LMS content route.
      </p>
      <Link
        href={contentUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
      >
        Open material
      </Link>
    </div>
  );
}
