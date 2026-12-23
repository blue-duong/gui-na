/* =========================================================
   Nội dung — Na ♡ 22·12
   Chỉnh sửa thoải mái phần chữ ở đây.
   ========================================================= */

/* Ghép tiền tố base của app (Vite tự đặt khi deploy, ví dụ "/ten-repo/")
   với đường dẫn file trong /public, để ảnh và nhạc chạy đúng cả khi
   host ở gốc "/" lẫn ở đường dẫn con của GitHub Pages. */
export const media = (path: string) => `${import.meta.env.BASE_URL}media/${path}`;

export const VIDEO_SRC = media("video-birthday.mp4");

export const MUSIC_SRC = media("music.mp3");

export const TULIPS = {
  closed: media("tulip/bouquet-closed.png"),
  open: media("tulip/bouquet-open.png"),
  bow: media("tulip/pink-ribbon-bow.png"),
  tag: media("tulip/for-you-tag-and-hearts.png"),
  petals: media("tulip/flower-petals.png"),
  leaves: media("tulip/leaves-and-filler-flowers.png"),
  individual: media("tulip/tulips-individual.png"),
  ribbon: media("tulip/ribbon-streamers.png"),
  swatches: media("tulip/wrapping-paper-swatches.png"),
  sheet: media("tulip/full-asset-sheet.png"),
};

export const COVER = {
  kicker: "Món quà nhỏ",
  title: "Gửi Na",
  subtitle: "",
  hint: "Chạm để mở",
};

export const VIDEO_PAGE = {
  label: "Món quà đầu tiên",
  title: "HAPIBÖRDAYYY NA IUUUU",
  note: "Coi mấy khứa nó làm gì cho em nè :>>>",
};

export const LETTER = {
  label: "",
  title: "Gửi egg head của anhhhh",
  paras: [
    "Na ơi, chúc mừng sinh nhật bé của ba!.. này cũng là handmade á nhen",
    "Géc géc tính mua hoa mà hăm cho muaaa. Anh mới tập code 3d nên anh làm bó hoa này tặng em- khúc sau còn nữa á nhen",
    "Anh muốn được tổ chức ngoài đời cho em. Gửi em con môi khăm pự pự để ôm ngủ, để mặc đồ, để nhớ anh hennn",
    "Sinh nhật này anh chúc em hạnh phúc. Anh luôn ở đây, thương em bè be bé bé nhiều nhắm.",
  ],
  signedBy: "— Dưn chù chu chú chú",
};

export const WISH = {
  label: "điều ước",
  title: "Thổi nến nào, Na",
  note: "Nhắm mắt lại, ước một điều em muốn nhất. Rồi thổi nhẹ một hơi cho nến tắt nhé.",
  cta: "Thổi nến",
  relight: "Thắp lại nến",
  done: "Điều ước đã được gửi đi ♡",
  greeting: "Chúc mừng sinh nhật, Na ♡",
  wishNote: "Điều ước của em, mong rằng sẽ thành hiện thực.",
  after: "Anh không hứa sẽ làm em cười mỗi ngày, nhưng anh hứa sẽ ở đây, mỗi ngày.",
};
