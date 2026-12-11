from dsl import L, seg, CH10

SEGS = [
seg("ydse_setup", "diagram", {"heading": "Young's double slit experiment", "name": "ydse",
    "captions": ["Source S, a slit S₁ and S₂ (gap d), and a screen at distance D",
                 "Waves from S₁ and S₂ travel different paths to a point P",
                 "Path difference Δ = S₂P − S₁P = d sinθ ≈ d y / D",
                 "Bright fringe: Δ = nλ.  Dark fringe: Δ = (n + ½)λ"]}, [
    L("अब वेव ऑप्टिक्स का सबसे महत्वपूर्ण प्रयोग: यंग का द्विस्लिट प्रयोग। इसमें एक एकवर्णी स्रोत S से प्रकाश पहले एक पतली स्लिट पर पड़ता है, और फिर दो बहुत पास-पास की स्लिटों S एक और S दो पर।", show=1),
    L("दोनों स्लिटें एक ही तरंगाग्र से प्रकाश लेती हैं, इसलिए वे कोहेरेंट स्रोतों की तरह काम करती हैं। यही इस प्रयोग की सबसे चतुर बात है। स्लिटों के बीच की दूरी d है और उनसे पर्दे की दूरी D है।", show=1),
    L("पर्दे पर किसी बिंदु P पर दोनों स्लिटों से आने वाली तरंगें अलग-अलग दूरी तय करके पहुँचती हैं, इसलिए उनमें पथांतर होता है।", show=2),
    L("छोटे कोणों के लिए यह पथांतर Δ बराबर d साइन थीटा, यानी लगभग d गुणा y बटा D होता है, जहाँ y केंद्र से बिंदु P की दूरी है।", show=3),
    L("जहाँ पथांतर λ का पूर्ण गुणज होता है, यानी Δ बराबर n λ, वहाँ दोनों तरंगें एक ही फेज़ में मिलती हैं और चमकीली फ्रिंज बनती है।", show=4),
    L("और जहाँ पथांतर Δ बराबर n प्लस आधा गुणा λ होता है, वहाँ तरंगें विपरीत फेज़ में मिलती हैं और अंधेरी फ्रिंज बनती है। बीच में, जहाँ n बराबर शून्य है, केंद्रीय चमकीली फ्रिंज होती है।", show=4),
], chip=CH10, hold=4),

seg("ydse_derive", "text", {"heading": "Fringe width: derivation", "fs": 25, "items": [
    r"=(S_2P)^2-(S_1P)^2=\left(D^2+\left(y+\tfrac d2\right)^2\right)-\left(D^2+\left(y-\tfrac d2\right)^2\right)=2yd",
    r"=\Delta=S_2P-S_1P=\frac{2yd}{S_2P+S_1P}\approx\frac{2yd}{2D}=\frac{yd}{D}",
    r"=\text{Bright: }\frac{yd}{D}=n\lambda\ \Rightarrow\ y_n=\frac{n\lambda D}{d}",
    r"=\text{Dark: }\frac{yd}{D}=\left(n+\tfrac12\right)\lambda\ \Rightarrow\ y_n=\frac{(n+\frac12)\lambda D}{d}",
    r"=\beta=y_{n+1}-y_n=\frac{\lambda D}{d}"]}, [
    L("अब फ्रिंज की चौड़ाई निकालते हैं। पहले दोनों स्लिटों से बिंदु P की दूरियों के वर्गों का अंतर लेते हैं। पाइथागोरस से एस दो पी वर्ग माइनस एस एक पी वर्ग बराबर दो y d आता है।", show=1),
    L("इसे हम ऐसे लिखते हैं: पथांतर Δ बराबर दो y d बटा दोनों दूरियों का योग। क्योंकि D बहुत बड़ा है, दोनों दूरियों का योग लगभग दो D है। इसलिए Δ बराबर y d बटा D।", show=2),
    L("चमकीली फ्रिंज के लिए Δ बराबर n λ रखने पर y n बराबर n λ D बटा d आता है।", show=3),
    L("अंधेरी फ्रिंज के लिए Δ बराबर n प्लस आधा गुणा λ रखने पर y n बराबर n प्लस आधा गुणा λ D बटा d।", show=4),
    L("लगातार दो चमकीली या दो अंधेरी फ्रिंजों के बीच की दूरी, यानी फ्रिंज की चौड़ाई, बीटा बराबर λ D बटा d होती है। यह सभी फ्रिंजों के लिए एक समान है, यानी फ्रिंजें बराबर दूरी पर बनती हैं।", show=5),
], chip=CH10),

seg("ydse_pattern", "diagram", {"heading": "What decides the fringe width?  β = λD/d", "name": "ydse_pattern",
    "captions": ["Bright and dark fringes alternate with equal width β", "β is the distance between two successive bright (or dark) fringes",
                 "Larger wavelength (red): wider fringes", "Smaller wavelength (blue): narrower fringes",
                 "Larger slit separation d: narrower fringes", "Larger screen distance D: wider fringes"]}, [
    L("पर्दे पर तीव्रता बदलती रहती है, और चमकीली और अंधेरी फ्रिंजें बारी-बारी से बनती हैं।", show=1),
    L("दो लगातार चमकीली फ्रिंजों के बीच की दूरी ही फ्रिंज की चौड़ाई बीटा है, और बीटा बराबर λ D बटा d।", show=2),
    L("अब देखिए यह किन चीज़ों पर निर्भर करता है। अगर वेवलेंथ बढ़ाएँ, जैसे नीले की जगह लाल प्रकाश लें, तो फ्रिंजें चौड़ी हो जाती हैं।", show=3),
    L("और नीला प्रकाश लें, तो फ्रिंजें पतली हो जाती हैं।", show=4),
    L("अगर स्लिटों के बीच की दूरी d दुगुनी कर दें, तो फ्रिंज की चौड़ाई आधी रह जाती है। इसीलिए स्लिटें बहुत पास-पास रखनी पड़ती हैं, ताकि फ्रिंजें आँख से दिखें।", show=5),
    L("और पर्दे की दूरी D दुगुनी करने पर फ्रिंज की चौड़ाई भी दुगुनी हो जाती है। यानी बीटा, λ और D के समानुपाती और d के व्युत्क्रमानुपाती है।", show=6),
], chip=CH10, hold=4),

seg("ydse_extra", "text", {"heading": "Important results and questions", "fs": 26, "items": [
    r">Angular fringe width: $\theta = \dfrac{\beta}{D} = \dfrac{\lambda}{d}$",
    r"-In a medium of index $\mu$: $\lambda' = \lambda/\mu$, so $\beta' = \dfrac{\beta}{\mu}$ (set-up dipped in water: $\beta$ reduces)",
    r"-White light: central fringe is white; coloured fringes around it (violet closest, red farthest) because $\beta \propto \lambda$",
    r"-If one slit is covered, the fringes vanish and a single-slit pattern remains",
    r"-Fringes of equal width and nearly equal intensity: ideal two-slit interference"]}, [
    L("अब कुछ बहुत ज़रूरी बातें, जो बोर्ड में सैद्धांतिक प्रश्नों के रूप में आती हैं।", show=0),
    L("पहली, कोणीय फ्रिंज चौड़ाई। बीटा बटा D बराबर λ बटा d। यह D पर निर्भर नहीं करती।", show=1),
    L("दूसरी, अगर पूरा सेट-अप पानी में डुबो दें, तो वेवलेंथ λ बटा μ हो जाती है, इसलिए फ्रिंज की चौड़ाई भी घटकर बीटा बटा μ रह जाती है।", show=2),
    L("तीसरी, अगर सफ़ेद प्रकाश इस्तेमाल करें, तो केंद्र पर सारे रंग संपोषी होते हैं, इसलिए केंद्रीय फ्रिंज सफ़ेद होती है। इसके दोनों ओर रंगीन फ्रिंजें बनती हैं, जिनमें बैंगनी सबसे पास और लाल सबसे दूर होता है।", show=3),
    L("और चौथी, अगर एक स्लिट को ढक दें, तो व्यतिकरण वाली फ्रिंजें गायब हो जाती हैं और बस एक चौड़ा धुंधला पैटर्न दिखता है।", show=4),
], chip=CH10),

seg("ydse_num", "text", {"heading": "Numericals: Young's experiment", "fs": 24, "items": [
    r"?Q1. $\lambda = 600$ nm, $d = 1$ mm, $D = 1$ m. Find $\beta$ and the position of the 10th bright fringe.",
    r"=\beta=\frac{\lambda D}{d}=\frac{600\times10^{-9}\times1}{10^{-3}}=6\times10^{-4}\ \mathrm{m}=0.6\ \mathrm{mm},\quad y_{10}=10\beta=6\ \mathrm{mm}",
    r"?Q2. The set-up is now immersed in water ($\mu = 4/3$). New $\beta$?",
    r"#$\beta' = \beta/\mu = 0.6\times\frac34 = 0.45$ mm",
    r"?Q3. $\beta = 3$ mm, $d = 0.2$ mm, $D = 1$ m. Find $\lambda$.",
    r"#$\lambda = \dfrac{\beta d}{D} = \dfrac{3\times10^{-3}\times0.2\times10^{-3}}{1} = 6\times10^{-7}$ m $= 600$ nm"]}, [
    L("अब न्यूमेरिकल। पहला: λ छह सौ नैनोमीटर, d एक मिलीमीटर, D एक मीटर। फ्रिंज की चौड़ाई और दसवीं चमकीली फ्रिंज की स्थिति निकालिए।", show=1),
    L("बीटा बराबर λ D बटा d। मान रखने पर छह गुणा दस की घात ऋण चार मीटर, यानी शून्य दशमलव छह मिलीमीटर। दसवीं चमकीली फ्रिंज केंद्र से दस गुणा बीटा, यानी छह मिलीमीटर दूर होगी।", show=2),
    L("दूसरा: अब यही सेट-अप पानी में डुबो देते हैं, जिसका अपवर्तनांक चार बटा तीन है। नई फ्रिंज चौड़ाई क्या होगी?", show=3),
    L("बीटा प्राइम बराबर बीटा बटा μ, यानी शून्य दशमलव छह गुणा तीन बटा चार, जो शून्य दशमलव चार पाँच मिलीमीटर आता है।", show=4),
    L("तीसरा: फ्रिंज चौड़ाई तीन मिलीमीटर, d शून्य दशमलव दो मिलीमीटर, D एक मीटर है। तरंगदैर्ध्य निकालिए।", show=5),
    L("λ बराबर बीटा गुणा d बटा D, यानी छह गुणा दस की घात ऋण सात मीटर, यानी छह सौ नैनोमीटर। हर बार इकाइयाँ मीटर में बदलना न भूलें।", show=6),
], chip=CH10),

seg("diffraction", "diagram", {"heading": "Diffraction at a single slit", "name": "single_slit",
    "captions": ["Each point across the slit sends out a wavelet", "First minimum: a sinθ = λ",
                 "Intensity: a broad bright central maximum, weak side maxima", "Central maximum width = 2λD / a",
                 "A narrower slit gives a wider central maximum"]}, [
    L("अब विवर्तन, यानी डिफ्रैक्शन। जब प्रकाश किसी संकरी स्लिट से गुज़रता है, तो वह सीधा न जाकर ज्यामितीय छाया के भीतर भी मुड़कर फैल जाता है। यही विवर्तन है।", show=0),
    L("हाइगेन्स के सिद्धांत से समझिए: स्लिट के हर बिंदु से तरंगिकाएँ निकलती हैं, और पर्दे पर ये सब आपस में व्यतिकरण करती हैं।", show=1),
    L("पर्दे पर पहली अंधेरी जगह तब बनती है जब स्लिट के दोनों आधे हिस्सों से आने वाली तरंगों में λ बटा दो का पथांतर हो। तब हर जोड़ी नष्ट हो जाती है। इसकी शर्त है a साइन थीटा बराबर λ।", show=2),
    L("बाक़ी अंधेरी जगहें a साइन थीटा बराबर n λ पर बनती हैं, जहाँ n एक, दो, तीन आदि है।", show=2),
    L("तीव्रता का ग्राफ़ देखिए। बीच में एक चौड़ी, बहुत चमकीली केंद्रीय अधिकतम तीव्रता है, और दोनों ओर बहुत कमज़ोर द्वितीयक अधिकतम। पहला द्वितीयक अधिकतम केंद्रीय का केवल लगभग पाँच प्रतिशत होता है।", show=3),
    L("केंद्रीय अधिकतम की कोणीय चौड़ाई दो λ बटा a है, और पर्दे पर रैखिक चौड़ाई दो λ D बटा a।", show=4),
    L("अब ध्यान दीजिए: अगर स्लिट की चौड़ाई a कम करें, तो केंद्रीय अधिकतम चौड़ा हो जाता है। यानी स्लिट जितनी संकरी, प्रकाश उतना ज़्यादा फैलता है। विवर्तन तभी साफ़ दिखता है जब a, λ के आसपास हो।", show=5),
], chip=CH10, hold=4),

seg("diff_eq", "text", {"heading": "Single-slit diffraction: key formulas", "fs": 26, "items": [
    r"=a\sin\theta=n\lambda\quad(n=\pm1,\pm2,\dots)\ \text{ minima}",
    r"=\text{angular half-width of central maximum: }\theta\approx\frac{\lambda}{a}",
    r"=\text{width of central maximum: }2y_1=\frac{2\lambda D}{a}",
    r">Central maximum is the brightest and twice as wide as the others; side maxima fall rapidly in intensity",
    r"?Q. $a = 0.2$ mm, $\lambda = 600$ nm, $D = 1$ m. Width of central maximum?",
    r"#$\dfrac{2\lambda D}{a} = \dfrac{2\times600\times10^{-9}\times1}{0.2\times10^{-3}} = 6\times10^{-3}$ m $= 6$ mm (halve $a$ → 12 mm)"]}, [
    L("मुख्य सूत्र एक बार फिर देख लेते हैं। अंधेरी जगहें a साइन थीटा बराबर n λ पर, जहाँ n प्लस माइनस एक, दो, तीन।", show=1),
    L("केंद्रीय अधिकतम की कोणीय आधी चौड़ाई λ बटा a, और पूरी रैखिक चौड़ाई दो λ D बटा a होती है। ध्यान रखिए, केंद्रीय अधिकतम बाक़ी सब से दुगुना चौड़ा होता है।", show=3),
    L("एक न्यूमेरिकल: स्लिट की चौड़ाई शून्य दशमलव दो मिलीमीटर, λ छह सौ नैनोमीटर और D एक मीटर है। केंद्रीय अधिकतम की चौड़ाई निकालिए।", show=5),
    L("दो λ D बटा a बराबर दो गुणा छह सौ गुणा दस की घात ऋण नौ बटा शून्य दशमलव दो गुणा दस की घात ऋण तीन, यानी छह मिलीमीटर। अगर स्लिट आधी कर दें, तो यह बारह मिलीमीटर हो जाएगी।", show=6),
], chip=CH10),

seg("compare", "text", {"heading": "Interference vs diffraction", "table": {"fs": 22, "cols": ["Point", "Interference (Young)", "Diffraction (single slit)"], "rows": [
    ["Origin", "Superposition of waves from two coherent slits", "Superposition of wavelets from different parts of one slit"],
    ["Fringe width", "All fringes equal, $\\beta = \\lambda D/d$", "Unequal: central maximum is twice as wide"],
    ["Intensity", "Bright fringes nearly equally bright", "Falls off rapidly away from the centre"],
    ["Minima", "Dark fringes: $\\Delta = (n+\\tfrac12)\\lambda$", "Dark fringes: $a\\sin\\theta = n\\lambda$"],
    ["Fringes", "Large number of fringes", "A few fringes of decreasing brightness"]]}}, [
    L("अब इंटरफेरेंस और डिफ्रैक्शन की तुलना, जो बोर्ड में तीन अंक का लोकप्रिय सवाल है।", show=0),
    L("व्यतिकरण में दो कोहेरेंट स्लिटों की तरंगें मिलती हैं, जबकि विवर्तन में एक ही स्लिट के अलग-अलग हिस्सों की तरंगिकाएँ।", show=1),
    L("व्यतिकरण में सारी फ्रिंजें बराबर चौड़ाई की होती हैं, और विवर्तन में केंद्रीय अधिकतम सबसे चौड़ा होता है।", show=2),
    L("व्यतिकरण में चमकीली फ्रिंजों की तीव्रता लगभग बराबर रहती है, लेकिन विवर्तन में केंद्र से दूर जाने पर तीव्रता तेज़ी से घटती है।", show=3),
    L("और अंधेरी फ्रिंजों की शर्तें भी अलग हैं: एक में पथांतर n प्लस आधा गुणा λ, दूसरे में a साइन थीटा बराबर n λ।", show=4),
    L("व्यतिकरण में बहुत सारी फ्रिंजें दिखती हैं, और विवर्तन में थोड़ी सी, जिनकी चमक तेज़ी से घटती जाती है।", show=5),
], chip=CH10),

seg("board_tips", "text", {"heading": "Board exam: most asked questions", "fs": 26, "items": [
    "Why is displacement current needed? Write the Ampere–Maxwell law. (2–3 marks)",
    "Properties of EM waves / uses of each part of the EM spectrum (2–3 marks)",
    "Prove reflection or refraction using Huygens' principle (5 marks, with a neat figure)",
    "Fringe width $\\beta = \\lambda D/d$ and what changes it (3 marks)",
    "Interference vs diffraction; width of central maximum (3 marks)",
    ">Always draw the figure, write the formula, convert units to SI, then substitute"]}, [
    L("अब परीक्षा की तैयारी के कुछ सुझाव। सबसे ज़्यादा पूछे जाने वाले सवाल ये हैं।", show=0),
    L("एक: डिस्प्लेसमेंट करंट की ज़रूरत क्यों पड़ी, और एम्पीयर–मैक्सवेल नियम लिखिए।", show=1),
    L("दो: ईएम वेव के गुण, और स्पेक्ट्रम के हर हिस्से के उपयोग।", show=2),
    L("तीन: हाइगेन्स के सिद्धांत से परावर्तन या अपवर्तन का प्रमाण, जिसमें साफ़ और सही चित्र बनाना बहुत ज़रूरी है।", show=3),
    L("चार: फ्रिंज चौड़ाई का सूत्र और उसे बदलने वाली बातें। पाँच: व्यतिकरण और विवर्तन में अंतर, और केंद्रीय अधिकतम की चौड़ाई।", show=5),
    L("न्यूमेरिकल में हमेशा चित्र बनाइए, सूत्र लिखिए, इकाइयाँ एसआई में बदलिए, और फिर मान रखिए। इससे चरणों के अंक पक्के मिलते हैं।", show=6),
], chip=CH10, teacher="point"),

seg("final", "text", {"heading": "Final summary", "fs": 25, "items": [
    "$I_d = \\varepsilon_0\\, d\\Phi_E/dt$ · EM waves: transverse, $c = 1/\\sqrt{\\mu_0\\varepsilon_0}$, $E_0/B_0 = c$",
    "Spectrum: radio → microwave → IR → visible → UV → X-ray → gamma",
    "Huygens: envelope of secondary wavelets gives the new wavefront; $i = r$ and $\\sin i/\\sin r = v_1/v_2$",
    "$I = I_1 + I_2 + 2\\sqrt{I_1I_2}\\cos\\phi$; bright $\\Delta = n\\lambda$, dark $\\Delta = (n+\\tfrac12)\\lambda$",
    "Young's double slit: $\\beta = \\lambda D/d$, $\\beta' = \\beta/\\mu$ in a medium",
    "Single slit: minima $a\\sin\\theta = n\\lambda$, central width $2\\lambda D/a$"]}, [
    L("चलिए, पूरे लेक्चर का सार एक नज़र में देखते हैं।", show=0),
    L("डिस्प्लेसमेंट करंट बदलते इलेक्ट्रिक फ्लक्स से बनता है, और ईएम वेव ट्रांसवर्स है जिसकी चाल एक बटा रूट म्यू नॉट एप्सिलॉन नॉट है।", show=1),
    L("स्पेक्ट्रम का क्रम: रेडियो, माइक्रोवेव, इन्फ्रारेड, दृश्य प्रकाश, पराबैंगनी, एक्स-रे और गामा।", show=2),
    L("हाइगेन्स के सिद्धांत से परावर्तन में i बराबर r, और अपवर्तन में साइन i बटा साइन r बराबर v एक बटा v दो।", show=3),
    L("व्यतिकरण में तीव्रता का सूत्र याद रखिए, चमकीली फ्रिंज पर Δ बराबर n λ, और अंधेरी पर n प्लस आधा गुणा λ।", show=4),
    L("यंग के प्रयोग में फ्रिंज चौड़ाई बीटा बराबर λ D बटा d, और माध्यम में बीटा बटा μ।", show=5),
    L("और एकल स्लिट विवर्तन में अंधेरी जगहें a साइन थीटा बराबर n λ पर, केंद्रीय चौड़ाई दो λ D बटा a।", show=6),
], chip=CH10, teacher="cheer"),

seg("outro", "title", {"title": "All the best for your boards!", "subtitle": "Revise the diagrams and derivations once more"}, [
    L("यहीं पर हमारा लेक्चर पूरा होता है। आपने इलेक्ट्रोमैग्नेटिक वेव्स और वेव ऑप्टिक्स का पूरा सिलेबस देख लिया।"),
    L("एक बार पूरे चित्र और प्रमाण खुद बनाकर देखिए, और फिर पिछले सालों के प्रश्न हल कीजिए। आपको बोर्ड परीक्षा के लिए बहुत-बहुत शुभकामनाएँ!"),
], chip="CBSE CLASS 12", teacher="wave"),
]
