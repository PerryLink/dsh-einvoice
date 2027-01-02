# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness (DSH) के लिए ऑफ़लाइन इलेक्ट्रॉनिक इनवॉइस (`.ofd` / `.xml`) संग्रहण, संरचित पार्सिंग, डुप्लिकेट जांच, समीक्षा कतार, क्रेडिट-नोट लिंकिंग और निर्धारक ZIP आर्काइविंग प्लगइन, स्थानीय GB 32100-2015 और EN 16931 कोड सत्यापन के साथ।

![dsh-einvoice टूल कार्ड](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## परिचय

`dsh-einvoice` 12 स्थानीय-मात्र इनवॉइस प्रबंधन उपकरण प्रदान करता है जो `.ofd` आर्काइव (पारंपरिक `Attachs/original_invoice.xml` और ई-इनवॉइस `Tags/CustomTag.xml` + `ObjectRef`) तथा स्वतंत्र `.xml` फ़ाइलों के लिए SHA-256 इडेम्पोटेंट संग्रहण, 8 प्रमुख फ़ील्ड व लाइन आइटम पार्सिंग, पेजिनेटेड खोज, डुप्लिकेट जांच, विसंगति समीक्षा कतार, स्थानीय रसीद रिकॉर्डिंग, रेड-टू-ब्लू इनवॉइस लिंकिंग, निर्धारक ZIP आर्काइव/जांच/पुनर्स्थापना और ऑफ़लाइन GB 32100-2015 (mod-31) व EN 16931 कोड सत्यापन कवर करते हैं। वर्तमान में सार्वजनिक सिंथेटिक नमूनों के साथ `alpha` चरण में है।

## त्वरित शुरुआत

1. अपने DSH कार्यक्षेत्र में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### इंस्टॉल के बाद पहला प्रॉम्प्ट आज़माएं

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(अंतर्निहित नमूना: `samples/quickstart/input/invoice-a.xml`)*

2. अंतर्निहित क्विकस्टार्ट नमूना चलाएं:

```bash
node samples/quickstart/run.mjs
```

3. चैट में `./samples/` के नमूनों पर `invoice_ingest`, `invoice_parse` और `invoice_dedup` चलाएं, तथा आवश्यकतानुसार `invoice_review_queue` या `invoice_archive` का उपयोग करें।

> **पथ और सत्यापन सीमा नोट**: सभी इनपुट पथ `DSH_EINVOICE_INPUT_ROOTS` तक सीमित हैं। यह प्लगइन पूरी तरह ऑफ़लाइन चलता है और कर प्राधिकरण पोर्टल से संपर्क नहीं करता (`tax_verified=false`)।

![dsh-einvoice क्विकस्टार्ट उदाहरण](docs/assets/quickstart.png)

## मुख्य क्षमताएं

- **इडेम्पोटेंट मूल संग्रहण**: `invoice_ingest` 50 MB तक की `.ofd`/`.xml` फ़ाइलें स्वीकार करता है, SHA-256 से डुप्लिकेट हटाता है और `0600` अनुमतियों के साथ सहेजता है।
- **बहु-स्वरूप OFD / XML पार्सिंग**: `invoice_parse` (`ofd-zip-xml@1`) पारंपरिक OFD, ई-इनवॉइस OFD और स्वतंत्र XML को 8 फ़ील्ड, लाइन आइटम, `field_evidence` और `unknown_fields` में पार्स करता है।
- **डुप्लिकेट जांच, समीक्षा कतार और रेड-ब्लू लिंकिंग**: `invoice_dedup` इनवॉइस नंबर या विक्रेता टैक्स आईडी + तिथि + कुल राशि से डुप्लिकेट खोजता है; `invoice_review_queue` विसंगतियां चिह्नित करता है; `invoice_redlink` रेड इनवॉइस को मूल ब्लू इनवॉइस से जोड़ता है (`E_INV_REDLINK_BOUND`)।
- **निर्धारक आर्काइव और पुनर्स्थापना**: `invoice_archive`, `invoice_check` और `invoice_restore` `manifest.json` के साथ निर्धारक ZIP पैकेजिंग व अखंडता जांच प्रदान करते हैं।
- **ऑफ़लाइन कोड जांच और स्थानीय रसीद**: `invoice_tax_id_check` (GB 32100-2015 mod-31), `invoice_code_check` (EN 16931) और `invoice_record_receipt` (`tax_verified=false`) शामिल हैं।

## कार्यप्रणाली

![dsh-einvoice कार्यप्रवाह आरेख](docs/assets/dsh-einvoice-flow-v5-light.svg)

`fflate` OFD ZIP कंटेनर को अनपैक करता है और `fast-xml-parser` व `zod` संरचित फ़ील्ड को पार्स व सत्यापित करते हैं। इनपुट पथ `realpath` द्वारा `DSH_EINVOICE_INPUT_ROOTS` तक सीमित रहते हैं; सभी मूल फ़ाइलें, इंडेक्स और आर्काइव `DSH_EINVOICE_HOME` में बिना किसी बाहरी नेटवर्क कॉल के सहेजे जाते हैं।

## कमांड, टूल और UI

यह प्लगइन 12 मुख्य टूल (और पश्चगामी संगतता के लिए 2 अप्रचलित उपनाम `invoice_verify`, `invoice_receipt`) पंजीकृत करता है और इसमें कोई अलग Web UI नहीं है:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `invoice_ingest` | R1 (स्थानीय लेखन) | ≤50 MB `.ofd`/`.xml` को `0600` अनुमति से सहेजना व SHA-256 से डुप्लिकेट हटाना |
| `invoice_parse` | R0 (केवल-पठन) | OFD/XML को 8 फ़ील्ड, लाइन आइटम व `field_evidence` में पार्स करना |
| `invoice_query` | R0 (केवल-पठन) | संग्रहित इनवॉइस की पेजिनेटेड खोज (1–200 प्रति पृष्ठ) |
| `invoice_dedup` | R0 (केवल-पठन) | इनवॉइस नंबर या विक्रेता टैक्स आईडी + तिथि + कुल राशि से डुप्लिकेट जांच |
| `invoice_review_queue` | R1 (स्थानीय लेखन) | `entity_mismatch` / `missing_buyer_tax_id` के लिए समीक्षा कतार बनाना |
| `invoice_record_receipt` | R1 (स्थानीय लेखन) | स्थानीय रसीद सहेजना (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (स्थानीय लेखन) | रेड इनवॉइस को मूल ब्लू इनवॉइस से जोड़ना (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (स्थानीय लेखन) | `manifest.json` सहित निर्धारक ZIP आर्काइव बनाना |
| `invoice_check` | R0 (केवल-पठन) | आर्काइव और स्थानीय स्टोर की अखंडता जांचना |
| `invoice_restore` | R1 (स्थानीय लेखन) | आर्काइव से मूल फ़ाइलें और मेटाडेटा पुनर्स्थापित करना |
| `invoice_tax_id_check` | R0 (केवल-पठन) | 18-वर्ण GB 32100-2015 mod-31 टैक्स आईडी सत्यापित करना |
| `invoice_code_check` | R0 (केवल-पठन) | EN 16931 इनवॉइस कोड सत्यापित करना |

पूर्ण स्कीमा और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

स्टोरेज और इनपुट सीमाएं पर्यावरण चर के माध्यम से कॉन्फ़िगर की जाती हैं:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | मूल फ़ाइलों, इंडेक्स और आर्काइव के लिए स्थानीय रूट |
| `DSH_EINVOICE_INPUT_ROOTS` | वर्तमान कार्यशील निर्देशिका (`cwd`) | अनुमत इनपुट निर्देशिकाएं (`realpath` द्वारा सत्यापित) |

अधिक विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **पूरी तरह ऑफ़लाइन (कोई कर-विभाग सत्यापन नहीं)**: कोई नेटवर्क अनुरोध नहीं करता; `invoice_record_receipt` हमेशा `tax_verified=false` सेट करता है।
- **कोई OCR या PDF पार्सिंग नहीं**: केवल संरचित `.ofd` और `.xml` (50 MB तक) का समर्थन करता है।
- **फ़ाइलसिस्टम सीमा**: मूल फ़ाइलें `0600` अनुमति से सहेजी जाती हैं और इनपुट पथ `DSH_EINVOICE_INPUT_ROOTS` तक सीमित रहते हैं।

## संगतता

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुकूल) · License: Apache-2.0

रनटाइम निर्भरताएं: `fast-xml-parser`, `fflate`, `zod`।

## विस्तार और उन्नत उपयोग

- **मासिक लेखांकन पाइपलाइन**: `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` को जोड़ें और `dsh-invoice-ledger` या `dsh-ap-three-way` के साथ उपयोग करें।
- **क्रेडिट-नोट ट्रैकिंग**: क्लोज़िंग से पहले `invoice_redlink` से स्पष्ट 1-से-1 मैपिंग सुनिश्चित करें।

## FAQ

**क्या यह प्लगइन ऑनलाइन कर प्राधिकरण से इनवॉइस की सत्यता जांच सकता है?**
नहीं। यह पूरी तरह ऑफ़लाइन चलता है। बाहरी या मैनुअल रसीद स्थानीय रूप से सहेजने के लिए `invoice_record_receipt` (`tax_verified=false`) का उपयोग करें।

**PDF इनवॉइस क्यों अस्वीकार किए जाते हैं?**
यह प्लगइन बिना OCR के केवल संरचित `.ofd` और `.xml` फ़ाइलों को पार्स करता है। कृपया मूल OFD/XML फ़ाइल प्राप्त करें।

**क्या `invoice_verify` और `invoice_receipt` अभी भी समर्थित हैं?**
ये पश्चगामी संगतता के लिए अप्रचलित उपनाम हैं; नए एकीकरण के लिए `invoice_record_receipt` और वर्तमान टूल नामों का उपयोग करें।

## इकोसिस्टम और अंतर-संचालनीयता

`dsh-einvoice` PerryLink DSH वित्त प्लगइन परिवार की ई-इनवॉइस पार्सिंग और आर्काइव परत है, जो `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` और `dsh-finclose-workbench` के साथ काम करती है। पूर्ण सूची के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के अंतर्गत जारी।
