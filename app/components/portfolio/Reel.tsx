'use client'
import BackToTop from '../icons/BackToTop';
import { ReelContent } from '@/interfaces/Content';

interface ReelProps {
    content: ReelContent | undefined
}

const Reel = ( props: ReelProps ) => {
    const content = props.content;
    const title = typeof content?.title === "string" ? content.title : "Motion Reel";
    const shortDescription = typeof content?.shortDescription === "string" ? content.shortDescription : "";
    const reelVideo = content?.embeddedVideoReel ?? "";

    let embeddedVideoCode = "";
    if (typeof reelVideo === "object" && reelVideo !== null && "json" in reelVideo &&
        Array.isArray(reelVideo.json.content) && reelVideo.json.content.length > 0) {
        const firstContent = reelVideo.json.content[0];
        if ("content" in firstContent && Array.isArray(firstContent.content) && firstContent.content.length > 0) { 
            if ("value" in firstContent.content[0]) {
            embeddedVideoCode = firstContent.content[0].value;
            }
        }
    }

    return (
        <div>
            <div>
                <h1 className='text-center font-extralight text-xl mb-2'>{title}</h1>
                {/* <div className='p-6 font-extralight'>
                    {shortDescription}
                </div> */}
                <div className="w-full mb-6">
                {reelVideo === "" ? (
                    <div 
                        className="reel-container" 
                        dangerouslySetInnerHTML={{__html: embeddedVideoCode}}
                        suppressHydrationWarning={true}
                    ></div>
                ) : (
                    <div 
                        className="reel-container" 
                        dangerouslySetInnerHTML={{__html: embeddedVideoCode}}
                        suppressHydrationWarning={true}
                    ></div>
                )}
            </div>
                <BackToTop />
            </div>
        </div>
    )
}

export default Reel;