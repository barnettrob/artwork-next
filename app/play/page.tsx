import AllWork from '../components/portfolio/AllWork';
import { getArtworkFeedPage } from '../lib/artworkFeed';
import { ARTWORK_PAGE_SIZE } from '../lib/scrollPagination';

export default async function Home() {
  const { items, total } = await getArtworkFeedPage("play", 0, ARTWORK_PAGE_SIZE);
  const title = "Play";

  return (
    <div>
      <div className='p-6 font-extralight personal-work'>
        <h1 className='text-center mb-2'>{title}</h1>
        <AllWork
          key="play"
          images={items}
          layout="masonry"
          feed="play"
          hasMore={items.length < total}
        />
      </div>
    </div>
  )
}