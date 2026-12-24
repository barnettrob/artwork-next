import { getAllMotionMediaPieces, getMotionMediaPiece } from "../lib/api";
import PageNotFound from "../components/PageNotFound";
import SingleMotionMediaPiece from "../components/portfolio/SingleMotionMediaPiece";
import MotionMediaListContent from "../components/portfolio/MotionMediaListContent";

interface MotionMediaPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const motionMediaPieces = await getAllMotionMediaPieces();

    return Array.isArray(motionMediaPieces)
      ? motionMediaPieces.flatMap((piece) =>
          typeof piece?.slug === "string" ? [{ slug: piece.slug }] : []
        )
      : [];
}

const MotionMediaPiece = async ({ params }: MotionMediaPageProps) => {
    const { slug } = await params;

    // Need all content data for single piece if we want
    // a pagination to the next motion media piece.
    const [motionMediaPiece, motionMediaAllContent] = await Promise.all([
      getMotionMediaPiece(slug),
      MotionMediaListContent(),
    ]);

    if (!motionMediaPiece) {
        return <PageNotFound />;
    }

  return (
    <SingleMotionMediaPiece 
      key={slug}
      content={motionMediaPiece} 
      allContent={motionMediaAllContent} 
      slug={slug}
    />
  )
}

export default MotionMediaPiece;