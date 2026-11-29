import { useEffect, useRef, useState } from "react";
import { ZALO_PHONE } from "@/data/mock";
import { prefersReducedMotion } from "@/hooks/motion";
import { track } from "@/lib/analytics";
import LeadForm from "./LeadForm";
import ZaloLink from "./ZaloLink";

const DEFAULT_LABEL = "Sao chép";

// "0335529408" → "0335 529 408" (đã có khoảng trắng thì giữ nguyên)
const PHONE_TEXT = ZALO_PHONE.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");

export default function Final() {
  const ref = useRef<HTMLElement>(null);
  const phoneRef = useRef<HTMLSpanElement>(null);

  // Bật sẵn hiệu ứng nếu người dùng chọn giảm chuyển động
  // hoặc trình duyệt không có IntersectionObserver.
  // Tính ngay lúc khởi tạo state nên không cần setState trong effect.
  const [go, setGo] = useState(
    () =>
      typeof window !== "undefined" &&
      (prefersReducedMotion() || !("IntersectionObserver" in window)),
  );
  const [label, setLabel] = useState(DEFAULT_LABEL);

  // Vệt vàng quét qua khi khối cuối vào màn hình
  useEffect(() => {
    const el = ref.current;
    if (!el || go) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            setGo(true); // gọi trong callback: hợp lệ
            io.disconnect();
          }
        }),
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [go]);

  // Trả nhãn nút về ban đầu sau 2 giây
  useEffect(() => {
    if (label === DEFAULT_LABEL) return;
    const timer = setTimeout(() => setLabel(DEFAULT_LABEL), 2000);
    return () => clearTimeout(timer);
  }, [label]);

  async function copy() {
    track("sao_chep_so");
    try {
      await navigator.clipboard.writeText(ZALO_PHONE);
      setLabel("Đã sao chép");
    } catch {
      // Không sao chép được thì bôi đen số để người dùng tự copy
      const el = phoneRef.current;
      const s = getSelection();
      if (el && s) {
        const r = document.createRange();
        r.selectNodeContents(el);
        s.removeAllRanges();
        s.addRange(r);
      }
      setLabel("Đã chọn số");
    }
  }

  return (
    <section
      ref={ref}
      className={
        "wrap relative overflow-hidden bg-navy py-24 text-center text-white max-[640px]:py-[72px]" +
        (go ? " go" : "")
      }
      id="final"
      aria-labelledby="final-h"
    >
      {/* Lớp hiệu ứng không được chặn cú bấm */}
      <div className="streak pointer-events-none" aria-hidden="true"></div>
      {/* Nội dung nằm trên lớp hiệu ứng */}
      <div className="relative z-10 mx-auto max-w-[1024px]">
        <img
          className="mx-auto mb-[34px] block h-[clamp(56px,10vw,88px)] w-auto"
          src="/logo-cwk-vang.png"
          alt="CWK Media"
          width={560}
          height={183}
          loading="lazy"
        />
        <h2 className="sec-h" id="final-h">
          Bạn quay.
          <br />
          CWK lo hậu kỳ.
        </h2>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-[22px]">
          <ZaloLink className="pill pill-yellow" viTri="khoi_cuoi">
            Nhắn Zalo cho CWK
          </ZaloLink>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-[14px] text-[15px] text-[#c7cfe0]">
          Zalo{" "}
          <span
            ref={phoneRef}
            className="font-medium tracking-[.02em] text-white tabular-nums select-all"
            id="phone"
          >
            {PHONE_TEXT}
          </span>
          <button
            type="button"
            id="copy"
            className="cursor-pointer rounded-[980px] border border-[rgba(255,255,255,.35)] bg-transparent px-[14px] py-[6px] text-[13px] leading-[normal] font-medium tracking-normal text-white"
            onClick={copy}
          >
            <span aria-live="polite">{label}</span>
          </button>
        </div>
        <LeadForm source="cuoi_trang" tone="dark" />
      </div>
    </section>
  );
}
