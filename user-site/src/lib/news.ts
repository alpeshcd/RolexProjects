// The line that runs through the header of a signed-in player, as on mastan99.com.
// VITE_NEWS_TEXT replaces it.
export const NEWS =
    import.meta.env.VITE_NEWS_TEXT ||
    "𝐓𝟐𝟎 𝐌𝐄𝐍'𝐒 𝐁𝐈𝐆 𝐁𝐀𝐒𝐇 𝟐𝟎𝟐𝟔🏆𝐂𝐔𝐏 𝐖𝐈𝐍𝐍𝐄𝐑 & 𝐒𝐏𝐄𝐂𝐈𝐀𝐋 𝐅𝐀𝐍𝐂𝐘 𝐌𝐀𝐑𝐊𝐄𝐓 𝐁𝐄𝐓𝐒 𝐒𝐓𝐀𝐑𝐓𝐄𝐃🏏 𝐂𝐑𝐈𝐂𝐊𝐄𝐓 𝐅𝐀𝐍𝐓𝐀𝐒𝐘𝟏𝟏 𝐈𝐒 𝐍𝐎𝐖 𝐀𝐕𝐀𝐈𝐋𝐀𝐁𝐋𝐄 𝐈𝐍 𝐎𝐔𝐑 𝐄𝐗𝐂𝐇𝐀𝐍𝐆𝐄 🏆𝐃𝐑𝐄𝐀𝐌 𝐁𝐈𝐆 𝐖𝐈𝐍 𝐁𝐈𝐆 🏆"

// The bold letters are symbols a screen reader spells out; this is plain text
export const NEWS_PLAIN = NEWS.normalize('NFKC')
