import Image from "next/image";
import { getAbout } from "../lib/api";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";

const About = async () => {
  const aboutPage = await getAbout();
  const aboutPageItems = typeof aboutPage !== "undefined" && "data" in aboutPage && 
  "pageCollection" in aboutPage.data && 
  "items" in aboutPage.data.pageCollection ? aboutPage.data.pageCollection.items : [];
  let title = "";
  if (Array.isArray(aboutPageItems) && aboutPageItems.length > 0) {
    title = "title" in aboutPageItems[0] ? aboutPageItems[0].title : title;
  }
  const fileUrl = aboutPageItems[0]?.file?.url;
  const fileLabel = aboutPageItems[0]?.fileLabel || "File";

  return (
    <div className='about p-6 grid grid-cols-1 md:grid-cols-2 gap-4 container mx-auto'>
      <h1 className="sr-only">{title || "About"}</h1>
      <div>
        <div style={{ maxWidth: "360px", margin: "0 auto" }}>
        <Image
          alt={title}
          src={aboutPageItems[0].picture.url}
          width={aboutPageItems[0].picture.width}
          height={aboutPageItems[0].picture.height}
          quality={80}
          placeholder='blur'
          blurDataURL='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAAXNSR0IArs4c6QAAAA1JREFUGFdjOHf4cAUAB4QCzf7jDSoAAAAASUVORK5CYII='
          priority
          sizes="(max-width: 360px) 100vw, 360px"
          style={{
            width: "100%",
            height: "auto"
          }} />
        </div>
      </div>
      <div className="description rich-text-description">
        {documentToReactComponents(aboutPageItems[0].body.json)}
        {fileUrl && (
          <p>
            <a href={fileUrl} target="_blank" rel="noopener noreferrer">{fileLabel}</a>
          </p>
        )}
      </div>
    </div>
  );
}

export default About