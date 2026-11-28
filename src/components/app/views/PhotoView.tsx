import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import { SAMPLE_PRESCRIPTION_IMAGE } from "@/lib/sample";
import styles from "../app.module.css";
import { Icon, L } from "../ui";

/**
 * One optional photo of the prescription after speaking. Opens the camera on
 * phones (capture="environment") and the file picker on laptops.
 */
export function PhotoView({
  lang,
  sample,
  photoOnly,
  onPhoto,
  onSkip,
  onUseSample,
}: {
  lang: LanguageCode;
  sample: boolean;
  photoOnly: boolean;
  onPhoto: (file: File) => void;
  onSkip: () => void;
  onUseSample: () => void;
}) {
  return (
    <div className={styles.body}>
      <div className={styles.home}>
        <L lang={lang} k="photoTitle" big />
        <p className={styles.hint}>{t(lang, "photoHint")}</p>
        {sample ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- static sample image */}
            <img className={styles.photoPreview} src={SAMPLE_PRESCRIPTION_IMAGE} alt="Sample prescription" />
            <button type="button" className={styles.primaryBtn} onClick={onUseSample}>
              <Icon name="camera" />
              <L lang={lang} k="useSamplePhoto" />
            </button>
          </>
        ) : (
          <>
            <label className={styles.mic}>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className={styles.hiddenInput}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = ""; // allow choosing the same file again
                  if (file) onPhoto(file);
                }}
              />
              <Icon name="camera" size={56} />
              <L lang={lang} k="takePhoto" />
            </label>
            {!photoOnly && (
              <button type="button" className={styles.secondaryBtn} onClick={onSkip}>
                <L lang={lang} k="skipPhoto" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
