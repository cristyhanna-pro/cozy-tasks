import type { MuralPhoto } from "@/lib/mural/pick";

function withUtm(href: string) {
  const url = new URL(href);
  url.searchParams.set("utm_source", "cozy_tasks");
  url.searchParams.set("utm_medium", "referral");
  return url.toString();
}

export function CardCredit({ photo }: { photo: MuralPhoto }) {
  return (
    <p className="font-ui text-xs">
      foto de{" "}
      <a className="underline" href={withUtm(photo.author_url)} target="_blank" rel="noreferrer">
        {photo.author}
      </a>{" "}
      no{" "}
      <a className="underline" href={withUtm(photo.photo_url)} target="_blank" rel="noreferrer">
        Unsplash
      </a>
    </p>
  );
}
