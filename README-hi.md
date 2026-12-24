# dsh-einvoice

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | [Português](README-pt.md) | हिन्दी

DeepSeek Harness (DSH) के लिए स्थानीय GB 32100-2015 और EN 16931 कोड सत्यापन के साथ ऑफ़लाइन इलेक्ट्रॉनिक चालान (`.ofd` / `.xml`) इनजेशन, संरचित पार्सिंग, डी-डुप्लिकेशन, समीक्षा कतार, रेड-टू-ब्लू चालान लिंकिंग और नियतात्मक आर्काइविंग।

![dsh-einvoice tool card](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## अवलोकन

`dsh-einvoice` 12 स्थानीय चालान प्रबंधन टूल प्रदान करता है जो `.ofd` आर्काइव (लीगेसी `Attachs/original_invoice.xml` और ई-चालान `Tags/CustomTag.xml` + `ObjectRef` दोनों लेआउट) और स्टैंडअलोन `.xml` चालानों को कवर करते हैं। इसमें बाइट-आइडेंपोटेंट SHA-256 इनजेस्ट, 8 मुख्य फ़ील्ड + लाइन आइटम और साक्ष्य पथ की संरचित पार्सिंग, पेजिनेटेड खोज, डी-डुप्लिकेशन, विसंगति समीक्षा कतार, स्थानीय रसीद रिकॉर्डिंग, रेड-चालान लिंकिंग, नियतात्मक ZIP आर्काइव/जांच/पुनर्स्थापना, और ऑफ़लाइन GB 32100-2015 mod-31 टैक्स ID व EN 16931 कोड सत्यापन शामिल हैं। वर्तमान में सार्वजनिक सिंथेटिक फ़िक्स्चर के साथ `alpha` में है।

## त्वरित शुरुआत

1. अपने DSH वर्कस्पेस में प्लगइन इंस्टॉल करें:

```bash
pnpm add dsh-einvoice
```

2. बंडल किया गया क्विकस्टार्ट नमूना चलाएँ:

```bash
node samples/quickstart/run.mjs
```

3. `.ofd` / `.xml` मूल फ़ाइलें सहेजने के लिए `invoice_ingest`, फ़ील्ड और साक्ष्य निकालने के लिए `invoice_parse`, तथा आवश्यकतानुसार `invoice_dedup`, `invoice_review_queue` या `invoice_archive` कॉल करें।

![dsh-einvoice quickstart example](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **आइडेंपोटेंट मूल इनजेशन**: `invoice_ingest` 50 MB तक की `.ofd`/`.xml` फ़ाइलें स्वीकार करता है, SHA-256 द्वारा डी-डुप्लिकेट करता है और `0600` अनुमतियों के साथ मूल सहेजता है।
- **साक्ष्य के साथ मल्टी-लेआउट OFD / XML पार्सिंग**: `invoice_parse` (`ofd-zip-xml@1`) लीगेसी OFD अटैचमेंट, ई-चालान `CustomTag.xml` + `ObjectRef` और स्टैंडअलोन XML को संभालता है, तथा 8 मुख्य फ़ील्ड, लाइन आइटम, `field_evidence` और `unknown_fields` लौटाता है।
- **डी-डुप्लिकेशन, समीक्षा कतार और रेड-चालान लिंकिंग**: `invoice_dedup` चालान संख्या या विक्रेता कर ID + तिथि + कुल के आधार पर डुप्लिकेट पहचानता है; `invoice_review_queue` `entity_mismatch` और `missing_buyer_tax_id` चिह्नित करता है; `invoice_redlink` नकारात्मक रेड चालानों को मूल ब्लू चालान से बाँधता है (डुप्लिकेट बाइंडिंग पर `E_INV_REDLINK_BOUND`)।
- **नियतात्मक आर्काइव, जांच और पुनर्स्थापना**: `invoice_archive`, `invoice_check` और `invoice_restore` `manifest.json` के साथ नियतात्मक ZIP आर्काइव पैकेज और सत्यापित करते हैं।
- **ऑफ़लाइन कोड जांच और स्थानीय रसीदें**: `invoice_tax_id_check` 18-वर्ण GB 32100-2015 mod-31 ID मान्य करता है; `invoice_code_check` EN 16931 कोड मान्य करता है; `invoice_record_receipt` स्पष्ट रूप से `verification_source=local_receipt` और `tax_verified=false` टैग की गई स्थानीय रसीदें लॉग करता है।

## यह कैसे काम करता है

![dsh-einvoice workflow diagram](docs/assets/dsh-einvoice-flow-v5-light.svg)

OFD ZIP कंटेनरों को `fflate` के माध्यम से अनपैक किया जाता है और `fast-xml-parser` व `zod` के साथ पार्स/मान्य किया जाता है। इनपुट फ़ाइल पथों को `DSH_EINVOICE_INPUT_ROOTS` के विरुद्ध `realpath` से सत्यापित किया जाता है। सभी मूल फ़ाइलें, इंडेक्स और आर्काइव शून्य बाहरी नेटवर्क ट्रैफ़िक के साथ `DSH_EINVOICE_HOME` में रहते हैं।

## कमांड, टूल और UI

यह प्लगइन 12 टूल पंजीकृत करता है (पिछली संगतता के लिए 2 पदावनत उपनाम `invoice_verify` और `invoice_receipt` सहित) और कोई कस्टम Web UI नहीं:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `invoice_ingest` | R1 (स्थानीय लेखन) | `.ofd`/`.xml` (≤50 MB) इनजेस्ट करता है, `0600` के रूप में सहेजता है, SHA-256 द्वारा डी-डुप्लिकेट करता है |
| `invoice_parse` | R0 (केवल-पठन) | लीगेसी OFD, ई-चालान OFD या स्टैंडअलोन XML को 8 फ़ील्ड, लाइन आइटम और `field_evidence` में पार्स करता है |
| `invoice_query` | R0 (केवल-पठन) | संग्रहीत चालानों पर पेजिनेटेड क्वेरी (प्रति पृष्ठ 1–200) |
| `invoice_dedup` | R0 (केवल-पठन) | चालान संख्या या विक्रेता कर ID + तिथि + कुल द्वारा डुप्लिकेट पहचानता है |
| `invoice_review_queue` | R1 (स्थानीय लेखन) | `entity_mismatch` / `missing_buyer_tax_id` चिह्नित करते हुए समीक्षा कतार बनाता है |
| `invoice_record_receipt` | R1 (स्थानीय लेखन) | स्थानीय रसीद दर्ज करता है (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (स्थानीय लेखन) | नकारात्मक रेड चालान को ब्लू चालान से बाँधता है (`E_INV_REDLINK_BOUND` सुरक्षा) |
| `invoice_archive` | R1 (स्थानीय लेखन) | `manifest.json` के साथ नियतात्मक ZIP आर्काइव बनाता है |
| `invoice_check` | R0 (केवल-पठन) | आर्काइव और स्थानीय स्टोर अखंडता की पुष्टि करता है |
| `invoice_restore` | R1 (स्थानीय लेखन) | आर्काइव से चालान और मेटाडेटा पुनर्स्थापित करता है |
| `invoice_tax_id_check` | R0 (केवल-पठन) | 18-वर्ण GB 32100-2015 mod-31 कर ID मान्य करता है |
| `invoice_code_check` | R0 (केवल-पठन) | EN 16931 चालान कोड मान्य करता है |

पूर्ण टूल स्कीमा, आउटपुट फ़ील्ड और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

रनटाइम स्टोरेज और इनपुट रूट पर्यावरण चर के माध्यम से कॉन्फ़िगर किए जाते हैं:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | मूल फ़ाइलों, इंडेक्स और आर्काइव के लिए स्थानीय रूट |
| `DSH_EINVOICE_INPUT_ROOTS` | वर्तमान कार्यशील निर्देशिका (`cwd`) | अनुमत इनपुट निर्देशिकाएँ, `realpath` द्वारा लागू |

संपूर्ण विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **केवल ऑफ़लाइन — कोई कर-प्राधिकरण सत्यापन नहीं**: शून्य नेटवर्क अनुरोध करता है और राष्ट्रीय कर पोर्टल के विरुद्ध प्रामाणिकता सत्यापित नहीं करता; `invoice_record_receipt` हमेशा `tax_verified=false` सेट करता है।
- **कोई OCR या PDF पार्सिंग नहीं**: केवल संरचित `.ofd` और `.xml` फ़ाइलों (प्रत्येक 50 MB तक) का समर्थन करता है; स्कैन की गई छवियों और PDF को पार्स नहीं किया जाता।
- **फ़ाइल सिस्टम नियंत्रण**: मूल फ़ाइलें `0600` अनुमतियों के साथ सहेजी जाती हैं और इनपुट पथ `realpath` द्वारा `DSH_EINVOICE_INPUT_ROOTS` तक सीमित रहते हैं।

## संगतता

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **6,640** (2026-10-31 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-einvoice); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

रनटाइम निर्भरताएँ: `fast-xml-parser`, `fflate`, `zod`.

## विस्तार और उन्नत उपयोग

- **मासिक लेखांकन पाइपलाइन**: `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` को श्रृंखलाबद्ध करें, फिर संरचित आउटपुट को `dsh-invoice-ledger` या `dsh-ap-three-way` में भेजें।
- **क्रेडिट-नोट ट्रैकिंग**: क्लोज़ से पहले स्पष्ट 1-से-1 रेड-टू-ब्लू चालान मैपिंग लागू करने के लिए `invoice_redlink` का उपयोग करें।

## सामान्य प्रश्न

**क्या यह प्लगइन कर प्राधिकरण के साथ ऑनलाइन चालान प्रामाणिकता सत्यापित कर सकता है?**
नहीं। यह सख्ती से ऑफ़लाइन काम करता है। बाहरी या मैन्युअल सत्यापन रसीद स्थानीय रूप से सहेजने के लिए `invoice_record_receipt` का उपयोग करें (जो `tax_verified=false` दर्ज करता है)।

**PDF चालान अस्वीकार क्यों किए जाते हैं?**
प्लगइन बिना OCR के मूल संरचित `.ofd` और `.xml` चालानों को पार्स करता है। इनजेस्ट करने से पहले मूल `.ofd` या `.xml` फ़ाइल प्राप्त करें।

**क्या `invoice_verify` और `invoice_receipt` अभी भी समर्थित हैं?**
वे पिछली संगतता के लिए पदावनत उपनाम के रूप में बने हुए हैं; नए एकीकरण को `invoice_record_receipt` और वर्तमान टूल नामों का उपयोग करना चाहिए।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

`dsh-einvoice` PerryLink DSH वित्त सूट में मूलभूत ई-चालान पार्सर और आर्काइव परत है, जो `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` और `dsh-finclose-workbench` के साथ काम करता है। पूर्ण कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के तहत जारी।

<!-- automd:footer -->
