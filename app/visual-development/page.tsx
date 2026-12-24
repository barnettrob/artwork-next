import AllWork from '../components/portfolio/AllWork';
import { getArtworkFeedPage } from '../lib/artworkFeed';
import { ARTWORK_PAGE_SIZE } from '../lib/scrollPagination';

export default async function Home() {
  const title = "Visual Development";
  const { items, total } = await getArtworkFeedPage("visual-development", 0, ARTWORK_PAGE_SIZE);

  return (
    <div>
      <h1 className='text-center'>{title}</h1>
      <div className='p-6 font-extralight'>
        <AllWork
          key="visual-development"
          images={items}
          feed="visual-development"
          hasMore={items.length < total}
        />
      </div>
    </div>
  )
}