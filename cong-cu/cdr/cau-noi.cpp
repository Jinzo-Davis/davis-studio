// Cầu nối libcdr → JSON cho DS File. Toạ độ mm, trục Y hướng xuống.
#include <libcdr/libcdr.h>
#include <librevenge/librevenge.h>
#include <librevenge-stream/librevenge-stream.h>
#include <cmath>
#include <cstdio>
#include <memory>
#include <string>
#include <vector>

using librevenge::RVNGPropertyList;
using librevenge::RVNGPropertyListVector;
using librevenge::RVNGString;

/** Các ảnh trong file vừa đọc, libcdr (đã sửa) bỏ vào đây. */
std::vector<librevenge::RVNGBinaryData> dsAnhCdr;

namespace {
std::string so(double v, int le = 5) {
  if (!std::isfinite(v)) v = 0;
  char b[64]; snprintf(b, sizeof b, "%.*f", le, v);
  std::string s(b);
  if (s.find('.') != std::string::npos) { s.erase(s.find_last_not_of('0') + 1); if (s.back() == '.') s.pop_back(); }
  return s == "-0" ? "0" : s;
}
std::string chu(const char *p) {
  std::string r = "\"";
  for (; p && *p; p++) {
    unsigned char c = *p;
    if (c == '"' || c == '\\') { r += '\\'; r += c; }
    else if (c < 0x20) { char b[8]; snprintf(b, sizeof b, "\\u%04x", c); r += b; }
    else r += c;
  }
  return r + "\"";
}
double mm(const librevenge::RVNGProperty *q) {
  if (!q) return 0;
  const double v = q->getDouble();
  switch (q->getUnit()) { case librevenge::RVNG_POINT: return v * 25.4 / 72; case librevenge::RVNG_TWIP: return v * 25.4 / 1440; default: return v * 25.4; }
}
double mm(const RVNGPropertyList &p, const char *k) { return mm(p[k]); }
double tho(const RVNGPropertyList &p, const char *k, double m = 0) { return p[k] ? p[k]->getDouble() : m; }
std::string gt(const RVNGPropertyList &p, const char *k) { return p[k] ? p[k]->getStr().cstr() : ""; }

class GhiJson : public librevenge::RVNGDrawingInterface {
public:
  std::string ra;
  int trang = 0;
private:
  RVNGPropertyList m_kieu;
  std::string m_hinh, m_chu, m_nd, m_dsAnh;
  int m_soHinh = 0, m_anh = 0, m_bong = 0, m_mo = 0, m_chuyen = 0;
  bool m_dongDau = false, m_doanDau = false;

  static std::string duong(const RVNGPropertyListVector &v) {
    std::string d;
    for (unsigned long i = 0; i < v.count(); i++) {
      const RVNGPropertyList &p = v[i];
      const std::string a = gt(p, "librevenge:path-action");
      auto xy = [&](const char *x, const char *y) { return so(mm(p, x)) + " " + so(mm(p, y)); };
      if (a == "Z") d += "Z";
      else if (a == "M" || a == "L") d += a + xy("svg:x", "svg:y");
      else if (a == "C") d += "C" + xy("svg:x1", "svg:y1") + " " + xy("svg:x2", "svg:y2") + " " + xy("svg:x", "svg:y");
      else if (a == "Q") d += "Q" + xy("svg:x1", "svg:y1") + " " + xy("svg:x", "svg:y");
      else if (a == "A") d += "A" + xy("svg:rx", "svg:ry") + " " + so(tho(p, "librevenge:rotate")) + " " + so(tho(p, "librevenge:large-arc", 1)) + " " + so(tho(p, "librevenge:sweep", 1)) + " " + xy("svg:x", "svg:y");
    }
    return d;
  }
  void nut(const RVNGPropertyListVector &v) {
    const std::string d = duong(v);
    if (d.empty()) return;
    m_soHinh++;
    const std::string net = gt(m_kieu, "draw:stroke"), to = gt(m_kieu, "draw:fill");
    if (!m_hinh.empty()) m_hinh += ",\n";
    m_hinh += "{\"d\":\"" + d + "\"";
    if (!net.empty() && net != "none") m_hinh += ",\"vien\":" + chu(gt(m_kieu, "svg:stroke-color").c_str());
    if (to == "solid") m_hinh += ",\"to\":" + chu(gt(m_kieu, "draw:fill-color").c_str());
    else if (to == "gradient" || to == "bitmap") m_chuyen++;
    m_hinh += "}";
    if (gt(m_kieu, "draw:shadow") == "visible") m_bong++;
    if (tho(m_kieu, "draw:opacity", 1) < 1) m_mo++;
  }
public:
  void startDocument(const RVNGPropertyList &) override {}
  void endDocument() override {}
  void setDocumentMetaData(const RVNGPropertyList &) override {}
  void defineEmbeddedFont(const RVNGPropertyList &) override {}
  void startPage(const RVNGPropertyList &p) override {
    if (trang++) ra += ",\n";
    ra += "{\"w\":" + so(mm(p, "svg:width")) + ",\"h\":" + so(mm(p, "svg:height"));
    m_hinh.clear(); m_chu.clear(); m_dsAnh.clear(); m_soHinh = m_anh = m_bong = m_mo = m_chuyen = 0;
  }
  void endPage() override {
    ra += ",\"hinh\":[" + m_hinh + "],\"chu\":[" + m_chu + "],\"anh\":" + so(m_anh) + ",\"dsAnh\":[" + m_dsAnh + "]" + ",\"bong\":" + so(m_bong) + ",\"mo\":" + so(m_mo) + ",\"chuyen\":" + so(m_chuyen) + "}";
  }
  void startMasterPage(const RVNGPropertyList &) override {}
  void endMasterPage() override {}
  void setStyle(const RVNGPropertyList &p) override { m_kieu = p; }
  void startLayer(const RVNGPropertyList &) override {}
  void endLayer() override {}
  void startEmbeddedGraphics(const RVNGPropertyList &) override {}
  void endEmbeddedGraphics() override {}
  void openGroup(const RVNGPropertyList &) override {}
  void closeGroup() override {}
  void drawRectangle(const RVNGPropertyList &) override {}
  void drawEllipse(const RVNGPropertyList &) override {}
  void drawPolygon(const RVNGPropertyList &) override {}
  void drawPolyline(const RVNGPropertyList &) override {}
  void drawPath(const RVNGPropertyList &p) override { if (auto *v = p.child("svg:d")) nut(*v); }
  /** `sau`: số hình đã ra trước ảnh. `goc`: góc trên trái, trên phải, dưới trái. `cat`: đường cắt ảnh. */
  void drawGraphicObject(const RVNGPropertyList &p) override {
    m_anh++;
    if (!p["libcdr:image"]) return;
    std::string s = "{\"so\":" + so(p["libcdr:image"]->getInt()) + ",\"sau\":" + so(m_soHinh) + ",\"goc\":[";
    for (const char *k : {"libcdr:x1", "libcdr:y1", "libcdr:x2", "libcdr:y2", "libcdr:x3", "libcdr:y3"}) s += (s.back() == '[' ? "" : ",") + so(mm(p, k));
    s += "]";
    if (const auto *v = p.child("libcdr:clip-path")) s += ",\"cat\":\"" + duong(*v) + "\"";
    if (!m_dsAnh.empty()) m_dsAnh += ",";
    m_dsAnh += s + "}";
  }
  void drawConnector(const RVNGPropertyList &) override {}

  void startTextObject(const RVNGPropertyList &p) override {
    m_nd = "{\"x\":" + so(mm(p, "svg:x")) + ",\"y\":" + so(mm(p, "svg:y")) + ",\"w\":" + so(mm(p, "svg:width")) + ",\"h\":" + so(mm(p, "svg:height")) + ",\"xoay\":" + so(tho(p, "librevenge:rotate")) + ",\"dong\":[";
    m_dongDau = true;
  }
  void endTextObject() override { if (!m_chu.empty()) m_chu += ",\n"; m_chu += m_nd + "]}"; }
  void openParagraph(const RVNGPropertyList &p) override {
    if (!m_dongDau) m_nd += ",";
    m_dongDau = false; m_doanDau = true;
    m_nd += "{\"can\":" + chu(gt(p, "fo:text-align").c_str());
    if (const auto *l = p["fo:line-height"]) m_nd += l->getUnit() == librevenge::RVNG_PERCENT ? ",\"cao\":" + so(l->getDouble()) : ",\"caoMm\":" + so(mm(l));
    m_nd += ",\"doan\":[";
  }
  void closeParagraph() override { m_nd += "]}"; }
  void openSpan(const RVNGPropertyList &p) override {
    if (!m_doanDau) m_nd += ",";
    m_doanDau = false;
    m_nd += "{\"font\":" + chu(gt(p, "style:font-name").c_str()) + ",\"co\":" + so(mm(p, "fo:font-size"));
    if (gt(p, "fo:font-weight") == "bold") m_nd += ",\"dam\":1";
    if (gt(p, "fo:font-style") == "italic") m_nd += ",\"ng\":1";
    if (p["style:text-scale"]) m_nd += ",\"be\":" + so(tho(p, "style:text-scale", 1));
    if (p["libcdr:shift-x"] || p["libcdr:shift-y"] || p["libcdr:rotate"]) m_nd += ",\"lech\":1";
    if (p["libcdr:letter-spacing"]) m_nd += ",\"gian\":" + so(tho(p, "libcdr:letter-spacing"));
    if (p["fo:color"]) m_nd += ",\"to\":" + chu(gt(p, "fo:color").c_str());
    if (p["svg:stroke-color"]) m_nd += ",\"vien\":" + chu(gt(p, "svg:stroke-color").c_str());
    m_nd += ",\"nd\":\"";
  }
  void closeSpan() override { m_nd += "\"}"; }
  void insertText(const RVNGString &t) override { const std::string s = chu(t.cstr()); m_nd += s.substr(1, s.size() - 2); }
  void insertTab() override { m_nd += " "; }
  void insertSpace() override { m_nd += " "; }
  void insertLineBreak() override { m_nd += "\\n"; }
  void insertField(const RVNGPropertyList &) override {}

  void startTableObject(const RVNGPropertyList &) override {}
  void openTableRow(const RVNGPropertyList &) override {}
  void closeTableRow() override {}
  void openTableCell(const RVNGPropertyList &) override {}
  void closeTableCell() override {}
  void insertCoveredTableCell(const RVNGPropertyList &) override {}
  void endTableObject() override {}
  void openOrderedListLevel(const RVNGPropertyList &) override {}
  void openUnorderedListLevel(const RVNGPropertyList &) override {}
  void closeOrderedListLevel() override {}
  void closeUnorderedListLevel() override {}
  void openListElement(const RVNGPropertyList &) override {}
  void closeListElement() override {}
  void defineParagraphStyle(const RVNGPropertyList &) override {}
  void defineCharacterStyle(const RVNGPropertyList &) override {}
  void openLink(const RVNGPropertyList &) override {}
  void closeLink() override {}
};

/** Bản Corel ghi trong đầu file (CDRH là 17). 0 nếu không phải .cdr. */
int banCua(librevenge::RVNGInputStream *s) {
  if (!s) return 0;
  s->seek(0, librevenge::RVNG_SEEK_SET);
  unsigned long n = 0;
  const unsigned char *b = s->read(12, n);
  if (!b || n < 12) return 0;
  if (b[0] == 'W' && b[1] == 'L') return 2;
  if (b[0] != 'R' || b[1] != 'I' || b[2] != 'F' || (b[8] | 32) != 'c' || (b[9] | 32) != 'd' || (b[10] | 32) != 'r') return 0;
  const int c = b[11];
  return c == ' ' ? 3 : c >= '1' && c <= '9' ? c - '0' : c >= 'A' ? c - 0x37 : 0;
}
std::string kq;
}

/** Trả JSON {ban, loi?, trang:[…]}. Chuỗi còn dùng được tới lần gọi sau. */
extern "C" const char *docCdr(const unsigned char *d, unsigned n) {
  int ban = 0;
  bool ok = false;
  GhiJson g;
  dsAnhCdr.clear();
  try {
    librevenge::RVNGStringStream s(d, n);
    ban = banCua(&s);
    if (!ban && s.isStructured())
      for (const char *t : {"content/riffData.cdr", "content/root.dat"}) {
        std::unique_ptr<librevenge::RVNGInputStream> c(s.getSubStreamByName(t));
        if (c && (ban = banCua(c.get()))) break;
      }
    ok = ban && libcdr::CDRDocument::isSupported(&s) && libcdr::CDRDocument::parse(&s, &g);
  } catch (...) { ok = false; }
  kq = "{\"ban\":" + so(ban) + (ok ? "" : ",\"loi\":1") + ",\"trang\":[" + (ok ? g.ra : "") + "]}";
  return kq.c_str();
}
/** Nội dung ảnh thứ i của lần đọc gần nhất, và độ dài. */
extern "C" const unsigned char *anhCdr(unsigned i) { return i < dsAnhCdr.size() ? dsAnhCdr[i].getDataBuffer() : nullptr; }
extern "C" unsigned coAnhCdr(unsigned i) { return i < dsAnhCdr.size() ? dsAnhCdr[i].size() : 0; }
extern "C" void boAnhCdr() { dsAnhCdr.clear(); dsAnhCdr.shrink_to_fit(); }
