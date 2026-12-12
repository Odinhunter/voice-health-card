# Writes e2e/fixtures/lab-report.pdf: a made-up 7-page digital lab report
# (page 1 results in Helvetica, which PDFs use without embedding; pages 2-7
# terms), to test PDF papers. Run: python3 scripts/make-test-pdf.py
def esc(s): return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
page1 = [(50, 790, 16, "City Diagnostics Lab"), (50, 765, 11, "Patient: Mr. Rohan Sharma   Age/Sex: 34 Y / M"),
         (50, 748, 11, "Date: 05/08/2026   Ref. by: Dr. S. Rao"), (50, 715, 12, "Test                 Result     Unit      Range"),
         (50, 695, 11, "Haemoglobin"), (200, 695, 11, "14.2"), (270, 695, 11, "g/dL"), (340, 695, 11, "13.0 - 17.0"),
         (50, 677, 11, "Platelet count"), (200, 677, 11, "2,45,000"), (270, 677, 11, "/cumm"), (340, 677, 11, "1,50,000 - 4,10,000"),
         (50, 659, 11, "Fasting Glucose"), (200, 659, 11, "92"), (270, 659, 11, "mg/dL"), (340, 659, 11, "70 - 100"),
         (50, 620, 11, "Impression: All values within normal limits.")]
pages = [page1] + [[(50, 790, 12, f"Terms and conditions, page {n}")] for n in range(2, 8)]
objs = ["<< /Type /Catalog /Pages 2 0 R >>", None, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
kids = []
for lines in pages:
    content = "".join(f"BT /F1 {size} Tf {x} {y} Td ({esc(t)}) Tj ET\n" for x, y, size, t in lines).encode()
    objs.append(f"<< /Length {len(content)} >>\nstream\n{content.decode()}endstream")
    objs.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents {len(objs)} 0 R >>")
    kids.append(f"{len(objs)} 0 R")
objs[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
out = b"%PDF-1.4\n"
offsets = []
for i, o in enumerate(objs, 1):
    offsets.append(len(out))
    out += f"{i} 0 obj\n{o}\nendobj\n".encode()
xref = len(out)
out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode() + "".join(f"{o:010d} 00000 n \n" for o in offsets).encode()
out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
open("e2e/fixtures/lab-report.pdf", "wb").write(out)
print(len(out), "bytes")
