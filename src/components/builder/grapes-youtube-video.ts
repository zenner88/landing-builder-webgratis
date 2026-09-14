import { getYouTubeEmbedUrl } from "@/lib/youtube-utils";

export const YOUTUBE_VIDEO_TYPE = "youtube-video";

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function setupYouTubeVideoPlugin(editor: any) {
  editor.Components.addType(YOUTUBE_VIDEO_TYPE, {
    isComponent: (el: HTMLElement) =>
      Boolean(el.getAttribute?.("data-component-type") === "youtube-video"),
    model: {
      defaults: {
        name: "Video YouTube",
        tagName: "div",
        droppable: false,
        editable: false,
        attributes: {
          "data-component-type": "youtube-video",
          "data-video-url": "",
          "data-video-caption": "",
        },
        traits: [
          {
            type: "text",
            name: "data-video-url",
            label: "URL YouTube",
            placeholder: "https://www.youtube.com/watch?v=...",
          },
          {
            type: "text",
            name: "data-video-caption",
            label: "Keterangan (Caption)",
            placeholder: "Tulis judul atau keterangan video di sini...",
          },
        ],
        style: {
          width: "100%",
          padding: "16px 0",
        },
      },

      init(this: any) {
        this.listenTo(
          this,
          "change:attributes:data-video-url change:attributes:data-video-caption",
          this.handleVideoChange
        );
        if (!this.components().length) {
          this.handleVideoChange();
        }
      },

      handleVideoChange(this: any) {
        const attrs = this.getAttributes();
        const rawUrl = attrs["data-video-url"] || "";
        const caption = attrs["data-video-caption"] || "";
        const embedUrl = getYouTubeEmbedUrl(rawUrl);
        const escapedCaption = escapeHtml(caption);

        const videoContent = embedUrl
          ? `<iframe width="100%" height="100%" loading="lazy" src="${embedUrl}" title="${escapedCaption || "YouTube Video"}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`
          : `<div class="lp-video-empty" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 10px; color: #94a3b8; padding: 24px; text-align: center; user-select: none;">
              <div style="width: 46px; height: 46px; border-radius: 50%; background: #1e293b; border: 1px solid #334155; display: flex; align-items: center; justify-content: center;">
                <div style="width: 0; height: 0; border-top: 7px solid transparent; border-bottom: 7px solid transparent; border-left: 11px solid #38bdf8; margin-left: 3px;"></div>
              </div>
              <div style="font-size: 13px; font-weight: 600; color: #f8fafc;">Masukkan URL Video YouTube</div>
              <div style="font-size: 11px; color: #94a3b8; max-width: 320px;">Klik blok ini lalu masukkan link YouTube pada tab Pengaturan (Traits) di sebelah kanan</div>
            </div>`;

        this.components(`
          <div style="max-width: 800px; margin: 0 auto; padding: 12px 16px; box-sizing: border-box; width: 100%;">
            <div style="position: relative; width: 100%; aspect-ratio: 16 / 9; background: #0b0f19; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.25);">
              ${videoContent}
            </div>
            ${caption ? `<p style="margin: 12px 0 0; text-align: center; font-size: 13px; font-weight: 500; color: #64748b;">${escapedCaption}</p>` : ""}
          </div>
        `);
      },
    },
  });
}
