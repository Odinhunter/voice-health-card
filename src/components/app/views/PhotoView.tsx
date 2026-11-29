import { t } from "@/i18n";
import { htmlLang, type LanguageCode } from "@/lib/languages";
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
    <>
      <div className={styles.body}>
        <h1 className={styles.screenTitle}>
          <L lang={lang} k="photoTitle" big />
        </h1>
        <p className={styles.lead} lang={htmlLang(lang)}>
          {t(lang, "photoHint")}
        </p>
        {sample ? (
          <figure className={styles.paper}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static sample image; next/image adds an inline style the CSP blocks */}
            <img className={styles.paperImg} src={SAMPLE_PRESCRIPTION_IMAGE} alt="Sample prescription" />
          </figure>
        ) : (
          <div className={styles.cameraArea}>
            <label className={styles.camera}>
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
              <Icon name="camera" size={48} />
              <L lang={lang} k="takePhoto" big />
            </label>
          </div>
        )}
      </div>
      <div className={styles.footer}>
        {sample ? (
          <button type="button" className={styles.primaryBtn} onClick={onUseSample}>
            <Icon name="camera" />
            <L lang={lang} k="useSamplePhoto" />
          </button>
        ) : (
          !photoOnly && (
            <button type="button" className={styles.secondaryBtn} onClick={onSkip}>
              <L lang={lang} k="skipPhoto" />
            </button>
          )
        )}
      </div>
    </>
  );
}
