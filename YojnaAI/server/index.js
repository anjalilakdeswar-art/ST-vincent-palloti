const express = require('express');
const cors = require('cors');
require('dotenv').config();
const rateLimit = require('express-rate-limit');

const app = express();

app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], credentials: true }));
app.use(express.json());

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// DB Setup
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

let isMockMode = false;
module.exports = { 
  pool,
  getMockMode: () => isMockMode
};

// Auto-create tables on startup
const createTables = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS user_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) UNIQUE,
        full_name VARCHAR(255),
        age INTEGER,
        gender VARCHAR(20),
        state VARCHAR(100),
        district VARCHAR(100),
        occupation VARCHAR(50),
        income_range VARCHAR(20),
        education VARCHAR(50),
        caste_category VARCHAR(20),
        has_disability BOOLEAN DEFAULT FALSE,
        is_bpl BOOLEAN DEFAULT FALSE,
        preferred_language VARCHAR(10) DEFAULT 'en',
        digilocker_verified BOOLEAN DEFAULT FALSE,
        aadhaar_masked VARCHAR(20),
        onboarding_complete BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS schemes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        name_hi VARCHAR(255),
        name_mr VARCHAR(255),
        ministry VARCHAR(255),
        category VARCHAR(50),
        description TEXT,
        description_hi TEXT,
        description_mr TEXT,
        eligibility_rules JSONB,
        benefits TEXT,
        documents_required TEXT[],
        application_steps JSONB,
        application_url VARCHAR(500),
        is_active BOOLEAN DEFAULT TRUE,
        view_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS chat_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        messages JSONB DEFAULT '[]',
        language VARCHAR(10) DEFAULT 'en',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bookmarks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        scheme_id INTEGER REFERENCES schemes(id),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, scheme_id)
      );

      CREATE TABLE IF NOT EXISTS application_tracker (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        scheme_id INTEGER REFERENCES schemes(id),
        status VARCHAR(30) DEFAULT 'planning',
        applied_date DATE,
        notes TEXT,
        rejection_reason TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE EXTENSION IF NOT EXISTS vector;

      CREATE TABLE IF NOT EXISTS scheme_chunks (
        id SERIAL PRIMARY KEY,
        scheme_id INTEGER REFERENCES schemes(id) ON DELETE CASCADE,
        chunk_type VARCHAR(20) NOT NULL,
        chunk_text TEXT NOT NULL,
        embedding vector(768),
        weight FLOAT DEFAULT 1.0,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS scheme_freshness (
        scheme_id INTEGER PRIMARY KEY REFERENCES schemes(id),
        last_verified TIMESTAMP DEFAULT NOW(),
        source_url TEXT,
        is_active BOOLEAN DEFAULT true
      );
    `);
    console.log('✅ Database tables ready');

    // Seed schemes if none exist
    const schemeCount = await pool.query('SELECT COUNT(*) FROM schemes');
    if (parseInt(schemeCount.rows[0].count) === 0) {
      console.log('🌱 Seeding schemes...');
      await seedSchemes();
      console.log('✅ Schemes seeded');
    }

    // Initialize RAG store after DB is ready
    const { initRAGStore } = require('./utils/ragStore');
    setTimeout(() => initRAGStore(pool), 3000);

  } catch (err) {
    console.error('⚠️ DB init error, switching to MOCK MODE:', err.message);
    isMockMode = true;
  }
};

const seedSchemes = async () => {
  const seedSQL = `
  INSERT INTO schemes (name, name_hi, name_mr, ministry, category, description, eligibility_rules, benefits, documents_required, application_steps, application_url) VALUES
  ('PM Kisan Samman Nidhi','पीएम किसान सम्मान निधि','पीएम किसान सन्मान निधी','Ministry of Agriculture','agriculture','Financial support of Rs 6000/year to small and marginal farmers in 3 installments of Rs 2000 each directly to bank accounts.','{"occupation": ["farmer"], "income_max": 200000}','Rs 6000 per year in 3 installments of Rs 2000 each via Direct Benefit Transfer to bank account',ARRAY['Aadhaar Card','Land ownership document (7/12 Utara / Khasra-Khatauni)','Bank passbook with IFSC','Mobile number linked to Aadhaar'],'[{"step":1,"en":"Visit pmkisan.gov.in","hi":"pmkisan.gov.in पर जाएं","mr":"pmkisan.gov.in ला भेट द्या"},{"step":2,"en":"Click Farmers Corner then New Farmer Registration","hi":"Farmers Corner पर क्लिक करें","mr":"Farmers Corner क्लिक करा"},{"step":3,"en":"Enter your Aadhaar number and select your State","hi":"आधार नंबर दर्ज करें और राज्य चुनें","mr":"आधार नंबर टाका आणि राज्य निवडा"},{"step":4,"en":"Fill in personal details and bank account details","hi":"व्यक्तिगत विवरण और बैंक खाता विवरण भरें","mr":"वैयक्तिक तपशील आणि बँक खाते तपशील भरा"},{"step":5,"en":"Upload your land ownership document","hi":"भूमि स्वामित्व दस्तावेज अपलोड करें","mr":"जमीन मालकी कागदपत्र अपलोड करा"},{"step":6,"en":"Complete eKYC using OTP on Aadhaar-linked mobile","hi":"आधार से जुड़े मोबाइल पर OTP से eKYC पूरी करें","mr":"आधारशी जोडलेल्या मोबाईलवर OTP ने eKYC पूर्ण करा"}]','https://pmkisan.gov.in'),

  ('PM Awas Yojana Gramin','प्रधानमंत्री आवास योजना ग्रामीण','प्रधानमंत्री आवास योजना ग्रामीण','Ministry of Rural Development','housing','Financial assistance for construction of pucca houses for homeless and those living in kutcha or dilapidated houses in rural areas.','{"area": "rural", "income_max": 300000, "is_bpl": true}','Rs 1.2 lakh in plains, Rs 1.3 lakh in hilly states. Additional Rs 12000 for toilet. 90 days MGNREGA wage support.',ARRAY['Aadhaar Card','BPL Certificate','Bank account linked to Aadhaar','Income certificate','Land ownership proof','Passport photograph'],'[{"step":1,"en":"Contact your Gram Panchayat and ask to be added to Awaas Plus list","hi":"ग्राम पंचायत जाएं और Awaas Plus सूची में नाम जोड़ने को कहें","mr":"ग्राम पंचायतला जा आणि Awaas Plus यादीत नाव जोडण्यास सांगा"},{"step":2,"en":"Submit all required documents at Panchayat office","hi":"पंचायत कार्यालय में दस्तावेज जमा करें","mr":"पंचायत कार्यालयात कागदपत्रे जमा करा"},{"step":3,"en":"Government worker will survey your existing house","hi":"सरकारी कर्मचारी घर का सर्वेक्षण करेगा","mr":"सरकारी कर्मचारी घराचे सर्वेक्षण करेल"},{"step":4,"en":"After approval receive first installment via DBT","hi":"स्वीकृति के बाद DBT से पहली किस्त मिलेगी","mr":"मंजुरीनंतर DBT द्वारे पहिला हप्ता मिळेल"}]','https://pmayg.nic.in'),

  ('Ayushman Bharat PM-JAY','आयुष्मान भारत पीएम-जेएवाई','आयुष्मान भारत पीएम-जेएवाई','Ministry of Health','health','Health insurance of Rs 5 lakh per family per year for secondary and tertiary hospitalization at empanelled hospitals.','{"income_max": 200000, "is_bpl": true, "family_based": true}','Rs 5 lakh health insurance per family per year. Cashless treatment at 25000+ empanelled hospitals. Covers pre and post hospitalization.',ARRAY['Aadhaar Card','Ration Card or SECC 2011 inclusion proof','Mobile number'],'[{"step":1,"en":"Check eligibility at pmjay.gov.in or call 14555","hi":"pmjay.gov.in पर पात्रता जांचें या 14555 पर कॉल करें","mr":"pmjay.gov.in वर पात्रता तपासा किंवा 14555 वर कॉल करा"},{"step":2,"en":"Visit nearest Common Service Centre or empanelled hospital","hi":"निकटतम CSC या सूचीबद्ध अस्पताल जाएं","mr":"जवळच्या CSC किंवा सूचीबद्ध रुग्णालयाला जा"},{"step":3,"en":"Get Ayushman Card using Aadhaar OTP verification","hi":"आधार OTP से आयुष्मान कार्ड बनवाएं","mr":"आधार OTP ने आयुष्मान कार्ड तयार करा"},{"step":4,"en":"Download Ayushman Card from beneficiary.nha.gov.in","hi":"beneficiary.nha.gov.in से कार्ड डाउनलोड करें","mr":"beneficiary.nha.gov.in वरून कार्ड डाउनलोड करा"}]','https://pmjay.gov.in'),

  ('PM Mudra Yojana Shishu','प्रधानमंत्री मुद्रा योजना शिशु','प्रधानमंत्री मुद्रा योजना शिशु','Ministry of Finance','business','Collateral-free loans up to Rs 50000 for micro enterprises under Shishu category.','{"occupation": ["self-employed", "farmer", "homemaker"], "income_max": 500000}','Loan up to Rs 50000. No collateral. Low interest rate.',ARRAY['Aadhaar Card','PAN Card if available','Business plan','Bank account passbook','2 passport photos','Proof of business address'],'[{"step":1,"en":"Visit nearest bank or Microfinance Institution","hi":"नजदीकी बैंक या MFI जाएं","mr":"जवळच्या बँक किंवा MFI ला जा"},{"step":2,"en":"Ask for Mudra Shishu loan form and fill completely","hi":"मुद्रा शिशु ऋण फॉर्म मांगें","mr":"मुद्रा शिशु कर्ज फॉर्म मागा"},{"step":3,"en":"Submit documents with business description","hi":"व्यवसाय विवरण के साथ दस्तावेज जमा करें","mr":"व्यवसाय वर्णनासह कागदपत्रे सादर करा"},{"step":4,"en":"Bank verification takes 7-14 working days","hi":"बैंक सत्यापन 7-14 कार्य दिवस लेता है","mr":"बँक पडताळणीस 7-14 कार्यदिवस लागतात"},{"step":5,"en":"Receive Mudra Debit Card linked to loan account","hi":"ऋण खाते से जुड़ा मुद्रा डेबिट कार्ड मिलेगา","mr":"कर्ज खात्याशी जोडलेले मुद्रा डेबिट कार्ड मिळेल"}]','https://mudra.org.in'),

  ('PM Ujjwala Yojana 2.0','प्रधानमंत्री उज्ज्वला योजना 2.0','प्रधानमंत्री उज्ज्वला योजना 2.0','Ministry of Petroleum and Natural Gas','social-welfare','Free LPG connection with first refill and stove to women from BPL households.','{"gender": "female", "income_max": 200000, "is_bpl": true}','Free LPG connection. First refill free. Cooking stove free. No security deposit.',ARRAY['Aadhaar Card','Ration Card or BPL certificate','Bank account passbook','Self-declaration of no existing LPG'],'[{"step":1,"en":"Visit nearest LPG distributor or apply at mylpg.in","hi":"नजदीकी LPG वितरक जाएं या mylpg.in पर आवेदन करें","mr":"जवळच्या LPG वितरकाकडे जा किंवा mylpg.in वर अर्ज करा"},{"step":2,"en":"Fill KYC form with Aadhaar and bank details","hi":"आधार और बैंक विवरण से KYC फॉर्म भरें","mr":"आधार आणि बँक तपशीलांसह KYC फॉर्म भरा"},{"step":3,"en":"Submit documents with self-declaration","hi":"स्व-घोषणा के साथ दस्तावेज जमा करें","mr":"स्व-घोषणापत्रासह कागदपत्रे जमा करा"},{"step":4,"en":"Complete eKYC using OTP on Aadhaar-linked mobile","hi":"आधार से जुड़े मोबाइल पर OTP से eKYC करें","mr":"आधारशी जोडलेल्या मोबाईलवर OTP ने eKYC करा"},{"step":5,"en":"LPG connection delivered home within 7 days","hi":"7 दिनों के भीतर घर पर LPG कनेक्शन मिलेगा","mr":"7 दिवसांत घरी LPG कनेक्शन येईल"}]','https://www.pmuy.gov.in'),

  ('Sukanya Samriddhi Yojana','सुकन्या समृद्धि योजना','सुकन्या समृद्धि योजना','Ministry of Finance','women','Small savings scheme for girl child offering high interest rate of 8.2% per annum with tax benefits.','{"has_girl_child": true, "girl_child_max_age": 10}','Interest rate 8.2% per annum. Min deposit Rs 250/year, max Rs 1.5 lakh/year. Full tax exemption under 80C. Matures in 21 years.',ARRAY['Girl child birth certificate','Guardian Aadhaar Card','Guardian PAN Card','Passport photographs'],'[{"step":1,"en":"Visit nearest Post Office or authorized bank (SBI, PNB)","hi":"निकटतम डाकघर या SBI, PNB जैसे बैंक जाएं","mr":"जवळच्या पोस्ट ऑफिस किंवा SBI, PNB बँकेत जा"},{"step":2,"en":"Ask for Sukanya Samriddhi Yojana account opening form","hi":"सुकन्या समृद्धि योजना खाता खोलने का फॉर्म मांगें","mr":"सुकन्या समृद्धि योजना खाते उघडण्याचा फॉर्म मागा"},{"step":3,"en":"Submit documents and make initial deposit of Rs 250","hi":"दस्तावेज जमा करें और न्यूनतम Rs 250 जमा करें","mr":"कागदपत्रे जमा करा आणि किमान Rs 250 ठेव करा"},{"step":4,"en":"Receive passbook and make regular yearly deposits","hi":"पासबुक प्राप्त करें और नियमित वार्षिक जमा करें","mr":"पासबुक मिळवा आणि नियमित वार्षिक ठेव करत राहा"}]','https://www.nsiindia.gov.in'),

  ('MGNREGA Job Card','मनरेगा जॉब कार्ड','मनरेगा जॉब कार्ड','Ministry of Rural Development','employment','Guaranteed 100 days of wage employment per year to every rural household for unskilled manual work.','{"area": "rural"}','100 days guaranteed employment per household per year. State minimum wages. Work within 5 km. Unemployment allowance if no work in 15 days.',ARRAY['Aadhaar Card','Residence proof (ration card/voter ID)','Bank account passbook','Passport photograph'],'[{"step":1,"en":"Go to Gram Panchayat and apply for Job Card in writing","hi":"ग्राम पंचायत जाएं और लिखित में जॉब कार्ड के लिए आवेदन करें","mr":"ग्राम पंचायतला जा आणि लेखी जॉब कार्डसाठी अर्ज करा"},{"step":2,"en":"Submit photograph and copy of Aadhaar card","hi":"फोटो और आधार कार्ड की प्रति जमा करें","mr":"फोटो आणि आधार कार्डची प्रत जमा करा"},{"step":3,"en":"Job Card issued within 15 days of application","hi":"आवेदन के 15 दिनों के भीतर जॉब कार्ड जारी होगा","mr":"अर्जाच्या 15 दिवसांत जॉब कार्ड जारी होईल"},{"step":4,"en":"Submit written demand for work at Gram Panchayat","hi":"ग्राम पंचायत में काम के लिए लिखित मांग जमा करें","mr":"ग्राम पंचायतला काम मागण्याची लेखी मागणी द्या"},{"step":5,"en":"Work allotted within 15 days, wages paid to bank account","hi":"15 दिनों में काम मिलेगा, मजदूरी सीधे बैंक में","mr":"15 दिवसांत काम मिळेल, वेतन थेट बँकेत"}]','https://nrega.nic.in'),

  ('PM SVANidhi Street Vendor Loan','पीएम स्वनिधि स्ट्रीट वेंडर लोन','पीएम स्वनिधि रस्त्यावरील विक्रेता कर्ज','Ministry of Housing and Urban Affairs','business','Micro credit for street vendors. First loan Rs 10000, second Rs 20000, third Rs 50000.','{"occupation": ["self-employed"], "vendor_type": "street_vendor"}','Collateral-free loan from Rs 10000. Repay in 12 months. Enhanced second loan. Cashback on digital transactions.',ARRAY['Aadhaar Card','Vendor Certificate from Urban Local Body','Bank account passbook','Mobile number'],'[{"step":1,"en":"Apply at pmsvanidhi.mohua.gov.in or nearest bank/MFI","hi":"pmsvanidhi.mohua.gov.in पर आवेदन करें या बैंक जाएं","mr":"pmsvanidhi.mohua.gov.in वर अर्ज करा किंवा बँकेत जा"},{"step":2,"en":"Get Certificate of Vending from Urban Local Body","hi":"शहरी स्थानीय निकाय से वेंडिंग प्रमाणपत्र लें","mr":"नगरपालिका कार्यालयातून वेंडिंग प्रमाणपत्र मिळवा"},{"step":3,"en":"Submit loan application with documents at bank","hi":"बैंक में दस्तावेजों के साथ ऋण आवेदन जमा करें","mr":"बँकेत कागदपत्रांसह कर्ज अर्ज सादर करा"},{"step":4,"en":"Loan disbursed within 30 days","hi":"30 दिनों में ऋण मिल जाएगा","mr":"30 दिवसांत कर्ज मिळेल"}]','https://pmsvanidhi.mohua.gov.in'),

  ('Atal Pension Yojana','अटल पेंशन योजना','अटल पेंशन योजना','Ministry of Finance','finance','Pension scheme guaranteeing monthly pension of Rs 1000 to Rs 5000 from age 60 for unorganized sector workers.','{"age_min": 18, "age_max": 40, "occupation": ["farmer","self-employed","homemaker","unemployed"]}','Monthly pension Rs 1000-5000 from age 60. Spouse gets same pension. Nominee gets corpus.',ARRAY['Aadhaar Card','Active bank account','Mobile number linked to Aadhaar'],'[{"step":1,"en":"Visit nearest bank branch or post office","hi":"नजदीकी बैंक शाखा या डाकघर जाएं","mr":"जवळच्या बँक शाखेत किंवा पोस्ट ऑफिसला जा"},{"step":2,"en":"Ask for APY subscriber registration form","hi":"APY सब्सक्राइबर पंजीकरण फॉर्म मांगें","mr":"APY नोंदणी फॉर्म मागा"},{"step":3,"en":"Choose desired pension amount (Rs 1000-5000/month)","hi":"प्रति माह Rs 1000-5000 पेंशन राशि चुनें","mr":"महिना Rs 1000-5000 मधील पेंशन रक्कम निवडा"},{"step":4,"en":"Set up auto-debit from bank account for monthly contribution","hi":"मासिक योगदान के लिए बैंक से ऑटो-डेबिट सेट करें","mr":"मासिक योगदानासाठी बँकेतून ऑटो-डेबिट सेट करा"}]','https://www.npscra.nsdl.co.in'),

  ('National Scholarship Portal','राष्ट्रीय छात्रवृत्ति पोर्टल','राष्ट्रीय शिष्यवृत्ती पोर्टल','Ministry of Education','education','Central portal for all government scholarships from Class 1 to PhD. One registration for multiple scholarships.','{"occupation": ["student"], "income_max": 250000}','Pre-matric and post-matric scholarships Rs 1000 to Rs 50000/year depending on scheme and level.',ARRAY['Aadhaar Card','Bank account passbook','Income certificate (below Rs 2.5 lakh)','Mark sheets','Bonafide certificate','Caste certificate if applicable'],'[{"step":1,"en":"Go to scholarships.gov.in and click New Registration","hi":"scholarships.gov.in पर जाएं और New Registration पर क्लिक करें","mr":"scholarships.gov.in वर जा आणि New Registration क्लिक करा"},{"step":2,"en":"Register with Aadhaar number and mobile number","hi":"आधार नंबर और मोबाइल से पंजीकरण करें","mr":"आधार नंबर आणि मोबाईलने नोंदणी करा"},{"step":3,"en":"Select the scholarship scheme to apply for","hi":"जिस छात्रवृत्ति के लिए आवेदन करना है उसे चुनें","mr":"जिया शिष्यवृत्तीसाठी अर्ज करायचा ती निवडा"},{"step":4,"en":"Fill application with academic and personal details","hi":"शैक्षणिक और व्यक्तिगत विवरण के साथ आवेदन भरें","mr":"शैक्षणिक आणि वैयक्तिक तपशीलांसह अर्ज भरा"},{"step":5,"en":"Upload documents and submit application","hi":"दस्तावेज अपलोड करें और आवेदन जमा करें","mr":"कागदपत्रे अपलोड करा आणि अर्ज सादर करा"},{"step":6,"en":"Institution verifies, Ministry approves and credits amount","hi":"संस्था सत्यापित करेगी, फिर मंत्रालय राशि जमा करेगा","mr":"संस्था पडताळणी करेल, मग मंत्रालय रक्कम जमा करेल"}]','https://scholarships.gov.in'),

  ('PM Vishwakarma Yojana','पीएम विश्वकर्मा योजना','पीएम विश्वकर्मा योजना','Ministry of MSME','employment','Comprehensive support for 18 traditional artisan trades with training, toolkit, credit and market linkage.','{"occupation": ["self-employed"], "traditional_artisan": true}','Rs 15000 toolkit. Free skill training with Rs 500/day stipend. Credit Rs 1 lakh (first), Rs 2 lakh (second). PM Vishwakarma Certificate.',ARRAY['Aadhaar Card','Mobile number linked to Aadhaar','Bank account','Self-declaration of trade/craft'],'[{"step":1,"en":"Register at pmvishwakarma.gov.in or nearest CSC","hi":"pmvishwakarma.gov.in पर पंजीकरण करें या CSC जाएं","mr":"pmvishwakarma.gov.in वर नोंदणी करा किंवा CSC ला जा"},{"step":2,"en":"Select your trade from 18 listed (carpenter, blacksmith, etc)","hi":"18 व्यापारों में से अपना चुनें (बढ़ई, लोहार आदि)","mr":"18 व्यवसायांमधून तुमचा निवडा (सुतार, लोहार इ.)"},{"step":3,"en":"Complete Aadhaar biometric verification at CSC","hi":"CSC पर आधार बायोमेट्रिक सत्यापन पूरा करें","mr":"CSC वर आधार बायोमेट्रिक पडताळणी पूर्ण करा"},{"step":4,"en":"Attend 5-day skill training and receive toolkit","hi":"5 दिवसीय कौशल प्रशिक्षण में भाग लें और टूलकिट पाएं","mr":"5 दिवसीय कौशल प्रशिक्षणात सहभागी व्हा आणि टूलकिट मिळवा"}]','https://pmvishwakarma.gov.in'),

  ('Kisan Credit Card','किसान क्रेडिट कार्ड','किसान क्रेडिट कार्ड','Ministry of Agriculture','agriculture','Credit for farmers at subsidized 4% interest rate for agricultural and allied activities.','{"occupation": ["farmer"], "income_max": 300000}','Credit up to Rs 3 lakh at 4% effective interest rate. Insurance included. Valid 5 years.',ARRAY['Aadhaar Card','Land ownership records (7/12 Utara)','Bank account passbook','Passport photo'],'[{"step":1,"en":"Visit nearest bank or cooperative bank","hi":"नजदीकी बैंक या सहकारी बैंक जाएं","mr":"जवळच्या बँक किंवा सहकारी बँकेत जा"},{"step":2,"en":"Ask for Kisan Credit Card application form","hi":"किसान क्रेडिट कार्ड आवेदन फॉर्म मांगें","mr":"किसान क्रेडिट कार्ड अर्ज फॉर्म मागा"},{"step":3,"en":"Submit land ownership documents for credit limit","hi":"क्रेडिट सीमा के लिए जमीन के दस्तावेज जमा करें","mr":"क्रेडिट मर्यादेसाठी जमीनीची कागदपत्रे सादर करा"},{"step":4,"en":"KCC issued within 14 working days after verification","hi":"सत्यापन के बाद 14 दिनों में KCC जारी होगा","mr":"पडताळणीनंतर 14 दिवसांत KCC जारी होईल"}]','https://pmkisan.gov.in/kcc'),

  ('Stand Up India Scheme','स्टैंड अप इंडिया योजना','स्टँड अप इंडिया योजना','Ministry of Finance','business','Bank loans Rs 10 lakh to Rs 1 crore for SC/ST and women entrepreneurs for greenfield enterprises.','{"gender": "female", "caste_category": ["SC","ST"], "occupation": ["self-employed","unemployed"]}','Composite loan Rs 10 lakh to Rs 1 crore. Repayable in 7 years.',ARRAY['Aadhaar Card','PAN Card','Detailed business plan','Caste certificate (SC/ST)','Bank account','UDYAM registration'],'[{"step":1,"en":"Apply at standupmitra.in or nearest scheduled commercial bank","hi":"standupmitra.in पर या बैंक शाखा में आवेदन करें","mr":"standupmitra.in वर किंवा बँक शाखेत अर्ज करा"},{"step":2,"en":"Prepare detailed business plan with cost, revenue projections","hi":"लागत, राजस्व अनुमान के साथ व्यवसाय योजना बनाएं","mr":"खर्च, महसूल अंदाजांसह व्यवसाय योजना तयार करा"},{"step":3,"en":"Submit loan application with all documents at bank","hi":"सभी दस्तावेजों के साथ बैंक में आवेदन जमा करें","mr":"सर्व कागदपत्रांसह बँकेत अर्ज सादर करा"}]','https://www.standupmitra.in'),

  ('PM Matru Vandana Yojana','प्रधानमंत्री मातृ वंदना योजना','प्रधानमंत्री मातृ वंदना योजना','Ministry of Women and Child Development','women','Cash incentive Rs 5000 for pregnant women and lactating mothers for first live birth.','{"gender": "female", "age_min": 19, "pregnant_or_lactating": true}','Rs 3000 first installment + Rs 2000 second installment = Rs 5000 total. Compensates wage loss and improves nutrition.',ARRAY['Aadhaar Card','Bank account passbook','MCP Card (Mother Child Protection)','Ration Card'],'[{"step":1,"en":"Register at nearest Anganwadi when pregnancy confirmed","hi":"गर्भावस्था की पुष्टि होने पर नजदीकी आंगनवाड़ी में पंजीकरण करें","mr":"गर्भधारणा निश्चित होताच जवळच्या अंगणवाडीत नोंदणी करा"},{"step":2,"en":"Fill PMMVY form 1A with Aadhaar and bank details","hi":"आधार और बैंक विवरण के साथ PMMVY फॉर्म 1A भरें","mr":"आधार आणि बँक तपशीलांसह PMMVY फॉर्म 1A भरा"},{"step":3,"en":"Receive Rs 3000 after early pregnancy registration","hi":"शुरुआती पंजीकरण के बाद Rs 3000 पहली किस्त मिलेगी","mr":"लवकर नोंदणीनंतर Rs 3000 पहिला हप्ता मिळेल"},{"step":4,"en":"Receive Rs 2000 after at least one antenatal checkup","hi":"एक प्रसवपूर्व जांच के बाद Rs 2000 दूसरी किस्त मिलेगी","mr":"एक प्रसवपूर्व तपासणीनंतर Rs 2000 दुसरा हप्ता मिळेल"}]','https://wcd.nic.in'),

  ('PM Fasal Bima Yojana','प्रधानमंत्री फसल बीमा योजना','प्रधानमंत्री पीक विमा योजना','Ministry of Agriculture','agriculture','Crop insurance providing financial support for crop loss due to natural calamities, pests and diseases.','{"occupation": ["farmer"], "land_required": true}','Insurance for crop loss. Premium only 2% for Kharif and 1.5% for Rabi. Government pays remaining premium.',ARRAY['Aadhaar Card','Land records (7/12 Utara/Khasra)','Bank account passbook','Sowing certificate from Patwari'],'[{"step":1,"en":"Apply at pmfby.gov.in or bank/CSC before sowing cutoff","hi":"बुआई सीजन से पहले pmfby.gov.in या बैंक/CSC पर आवेदन करें","mr":"पेरणी हंगामापूर्वी pmfby.gov.in किंवा बँक/CSC वर अर्ज करा"},{"step":2,"en":"Fill crop details, variety, and exact sowing date","hi":"फसल विवरण, किस्म और बुआई की सही तारीख भरें","mr":"पिकाचे तपशील, जात आणि पेरणीची अचूक तारीख भरा"},{"step":3,"en":"Pay premium share: 2% Kharif or 1.5% Rabi","hi":"प्रीमियम का हिस्सा दें: खरीफ 2% या रबी 1.5%","mr":"प्रीमियम वाटा भरा: खरीफ 2% किंवा रब्बी 1.5%"},{"step":4,"en":"If crop damaged, report within 72 hours by calling 14447","hi":"फसल क्षतिग्रस्त होने पर 72 घंटे में 14447 पर कॉल करें","mr":"पीक नुकसान झाल्यास 72 तासांत 14447 वर कॉल करा"}]','https://pmfby.gov.in'),

  ('PMEGP Employment Generation','पीएमईजीपी रोजगार सृजन कार्यक्रम','पीएमईजीपी रोजगार निर्मिती कार्यक्रम','Ministry of MSME','employment','Government subsidy 15-35% on project cost for setting up micro enterprises in non-farm sector.','{"age_min": 18, "occupation": ["unemployed","self-employed"]}','Subsidy 15-35% of project cost. Manufacturing up to Rs 50 lakh. Service up to Rs 20 lakh.',ARRAY['Aadhaar Card','PAN Card','Detailed project report','Education certificate','Caste certificate','Bank account'],'[{"step":1,"en":"Apply online at kviconline.gov.in","hi":"kviconline.gov.in पर ऑनलाइन आवेदन करें","mr":"kviconline.gov.in वर ऑनलाइन अर्ज करा"},{"step":2,"en":"Prepare project report with machinery, raw material costs","hi":"मशीनरी, कच्चे माल की लागत के साथ प्रोजेक्ट रिपोर्ट बनाएं","mr":"यंत्रसामुग्री, कच्च्या मालाच्या खर्चासह प्रकल्प अहवाल तयार करा"},{"step":3,"en":"Application reviewed by District Level Task Force","hi":"जिला स्तरीय कार्यबल समिति आवेदन की समीक्षा करती है","mr":"जिल्हा स्तरीय कार्यदल समिती अर्जाची समीक्षा करते"},{"step":4,"en":"After approval bank sanctions loan and subsidy released","hi":"स्वीकृति के बाद बैंक ऋण और सब्सिडी जारी करता है","mr":"मंजुरीनंतर बँक कर्ज आणि अनुदान जारी करते"}]','https://www.kviconline.gov.in'),

  ('Beti Bachao Beti Padhao','बेटी बचाओ बेटी पढ़ाओ','बेटी वाचवा बेटी शिकवा','Ministry of Women and Child Development','women','Scheme to improve welfare of girl child through preventing gender-biased practices and promoting girls'' education.','{"has_girl_child": true}','Financial incentives for girl education. Conditional cash through Sukanya Samriddhi Account. Community mobilization.',ARRAY['Girl child birth certificate','Aadhaar of parents/guardian','School enrollment proof'],'[{"step":1,"en":"Contact nearest ICDS Anganwadi centre","hi":"नजदीकी ICDS आंगनवाड़ी केंद्र से संपर्क करें","mr":"जवळच्या ICDS अंगणवाडी केंद्राशी संपर्क करा"},{"step":2,"en":"Open Sukanya Samriddhi Account for financial benefits","hi":"वित्तीय लाभ के लिए सुकन्या समृद्धि खाता खोलें","mr":"आर्थिक लाभासाठी सुकन्या समृद्धि खाते उघडा"},{"step":3,"en":"Ensure daughter is enrolled in school and attending","hi":"सुनिश्चित करें बेटी स्कूल में दाखिल है और जा रही है","mr":"मुलगी शाळेत दाखल असल्याची खात्री करा"}]','https://wcd.nic.in'),

  ('PM Jeevan Jyoti Bima Yojana','प्रधानमंत्री जीवन ज्योति बीमा योजना','प्रधानमंत्री जीवन ज्योति विमा योजना','Ministry of Finance','finance','Life insurance cover of Rs 2 lakh at just Rs 436 per year for people aged 18-50.','{"age_min": 18, "age_max": 50}','Rs 2 lakh life insurance on death for any reason. Annual premium Rs 436 only. Auto-renewed each year.',ARRAY['Aadhaar Card','Bank account linked to Aadhaar','Mobile number'],'[{"step":1,"en":"Visit your bank branch or open bank mobile app","hi":"बैंक शाखा जाएं या बैंक मोबाइल ऐप खोलें","mr":"बँक शाखेत जा किंवा बँकेचा मोबाईल अॅप उघडा"},{"step":2,"en":"Fill PMJJBY enrollment form with Aadhaar and bank details","hi":"आधार और बैंक विवरण के साथ PMJJBY फॉर्म भरें","mr":"आधार आणि बँक तपशीलांसह PMJJBY फॉर्म भरा"},{"step":3,"en":"Rs 436 auto-debited from bank account every year on 1st June","hi":"हर साल 1 जून को Rs 436 बैंक से स्वतः कटेगा","mr":"दरवर्षी 1 जूनला Rs 436 बँकेतून आपोआप कापेल"}]','https://www.jansuraksha.gov.in'),

  ('PM Scholarship Central Armed Police','पीएम छात्रवृत्ति केंद्रीय सशस्त्र पुलिस','पीएम शिष्यवृत्ती केंद्रीय सशस्त्र पोलिस','Ministry of Home Affairs','education','Scholarship for wards of Central Armed Police Forces and Railway Protection Force personnel for professional courses.','{"occupation": ["student"], "parent_occupation": ["armed_forces","police"]}','Rs 3000/month for boys, Rs 3500/month for girls in technical/professional courses.',ARRAY['Aadhaar Card','Parent service/discharge certificate','Course enrollment proof','Bank account passbook','Previous marksheets'],'[{"step":1,"en":"Apply online through National Scholarship Portal scholarships.gov.in","hi":"scholarships.gov.in के माध्यम से ऑनलाइन आवेदन करें","mr":"scholarships.gov.in द्वारे ऑनलाइन अर्ज करा"},{"step":2,"en":"Upload parent service certificate and course proof","hi":"माता-पिता का सेवा प्रमाण पत्र और कोर्स प्रमाण अपलोड करें","mr":"पालकाचे सेवा प्रमाणपत्र आणि कोर्स पुरावा अपलोड करा"},{"step":3,"en":"Institute verifies, Ministry approves and disburses","hi":"संस्था सत्यापित करती है, मंत्रालय मंजूर करके राशि देता है","mr":"संस्था पडताळणी करते, मंत्रालय मंजूर करून रक्कम देते"}]','https://scholarships.gov.in');
  `;
  await pool.query(seedSQL);
};

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/schemes', require('./routes/schemes'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/digilocker', require('./routes/digilocker'));
app.use('/api/tracker', require('./routes/tracker'));
app.use('/api/bookmarks', require('./routes/bookmarks'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'YojnaAI' }));

// RAG status endpoint
app.get('/api/rag/status', (req, res) => {
  const { getRAGStatus } = require('./utils/ragStore');
  res.json(getRAGStatus());
});

// RAG reindex endpoint
app.post('/api/rag/reindex', async (req, res) => {
  const { reindexRAGStore } = require('./utils/ragStore');
  reindexRAGStore(pool);
  res.json({ message: 'Reindexing started in background' });
});

const gracefulShutdown = async (signal) => {
  console.log(`\n[${signal}] Received. Shutting down gracefully...`);
  try {
    await pool.end();
    console.log('✅ Database pool closed');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during shutdown:', err.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`🚀 YojnaAI server running on port ${PORT}`);
    await createTables();
    try {
      const { seedSchemes } = require('./utils/seedData');
      await seedSchemes(pool);
      console.log('✅ Scheme database expanded');
    } catch (sErr) {
      console.warn('⚠️ Seeding skipped (duplicates or error):', sErr.message);
    }

    const { refreshAllSchemes } = require("./utils/schemeEnricher");
    refreshAllSchemes(pool).catch(e => console.warn("[Enricher]", e.message));
    setInterval(() => refreshAllSchemes(pool), 24 * 60 * 60 * 1000);
  });
}
