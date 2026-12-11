from dsl import L, seg, CH10

SEGS = [
seg("wo_intro", "text", {"heading": "Wave optics: why do we need it?", "fs": 27, "items": [
    "Ray optics: light travels in straight lines (lenses, mirrors)",
    "It cannot explain interference, diffraction, or the colours in a soap film",
    "Light is a wave: visible $\\lambda \\approx 400$–$700$ nm",
    "Wave effects show up when sizes are comparable to $\\lambda$",
    ">Huygens (1678): wave theory · Young (1801): interference · Maxwell: light is an EM wave"]}, [
    L("अब चैप्टर दस, यानी वेव ऑप्टिक्स। अब तक रे ऑप्टिक्स में हमने माना था कि प्रकाश सीधी रेखा में चलता है, और इससे लेंस और दर्पण की सारी बातें समझ आ गईं।", show=1),
    L("लेकिन रे ऑप्टिक्स व्यतिकरण, विवर्तन और साबुन के बुलबुले के रंगों को नहीं समझा सकता। इनके लिए प्रकाश को तरंग मानना पड़ता है।", show=2),
    L("दृश्य प्रकाश की वेवलेंथ चार सौ से सात सौ नैनोमीटर होती है। जब स्लिट या बाधा का आकार वेवलेंथ के आसपास होता है, तभी तरंग वाला व्यवहार साफ़ दिखता है।", show=4),
    L("हाइगेन्स ने तरंग सिद्धांत दिया, यंग ने प्रयोग से व्यतिकरण दिखाया, और मैक्सवेल ने बताया कि प्रकाश एक इलेक्ट्रोमैग्नेटिक वेव है।", show=5),
], chip=CH10),

seg("wavefront", "diagram", {"heading": "Wavefront", "name": "wavefronts",
    "captions": ["Point source: spherical wavefronts", "Very distant source: plane wavefronts", "Linear (slit) source: cylindrical wavefronts", "Rays are perpendicular to wavefronts"]}, [
    L("सबसे पहले वेवफ्रंट। किसी माध्यम में जिन सभी बिंदुओं पर तरंग का फेज़ एक जैसा हो, उन्हें जोड़ने वाली सतह को वेवफ्रंट या तरंगाग्र कहते हैं।", show=0),
    L("अगर प्रकाश का स्रोत एक बिंदु है, तो वेवफ्रंट गोलाकार होते हैं। ये हर दिशा में बराबर चाल से फैलते हैं।", show=1),
    L("अगर स्रोत बहुत दूर हो, तो उसका छोटा-सा हिस्सा हमें सीधा, यानी समतल वेवफ्रंट लगता है। जैसे सूरज की किरणें।", show=2),
    L("और अगर स्रोत एक पतली लंबी स्लिट हो, तो वेवफ्रंट बेलनाकार बनते हैं।", show=3),
    L("एक नियम हमेशा याद रखें: किरण हमेशा वेवफ्रंट के लंबवत होती है, और वेवफ्रंट आगे बढ़ने की दिशा किरण से तय होती है।", show=4),
], chip=CH10, hold=4),

seg("huygens", "diagram", {"heading": "Huygens' principle", "name": "huygens",
    "captions": ["Every point of a wavefront is a source of secondary wavelets", "After time t the wavelets have radius v t",
                 "The forward envelope is the new wavefront", "Only the forward envelope is used: no backward wave"]}, [
    L("हाइगेन्स का सिद्धांत बताता है कि वेवफ्रंट आगे कैसे बढ़ता है। इसके अनुसार, वेवफ्रंट का हर बिंदु एक नए स्रोत की तरह काम करता है, जिससे द्वितीयक तरंगिकाएँ यानी सेकेंडरी वेवलेट्स निकलती हैं।", show=1),
    L("ये तरंगिकाएँ माध्यम में उसी चाल से फैलती हैं जिस चाल से मूल तरंग चल रही थी। t समय बाद हर तरंगिका की त्रिज्या v गुणा t होती है।", show=2),
    L("अब इन सारी तरंगिकाओं को आगे की ओर से छूने वाली सतह, यानी उनका आवरण या एन्वेलप, t समय बाद का नया वेवफ्रंट होता है।", show=3),
    L("आपके मन में सवाल आ सकता है कि पीछे की तरफ़ भी तो तरंगिकाएँ बनती हैं। उन्हें हम नहीं गिनते, क्योंकि पीछे की ओर तरंगिकाओं का आयाम शून्य माना जाता है। इसलिए कोई पश्च तरंग नहीं बनती।", show=4),
], chip=CH10, hold=3),

seg("reflection", "diagram", {"heading": "Reflection by Huygens' principle", "name": "reflection",
    "captions": ["Plane wavefront AB approaches the mirror", "Wavelet from A has radius AE = BC", "Reflected wavefront CE", "Triangles ABC and AEC are congruent, so i = r"]}, [
    L("अब हाइगेन्स के सिद्धांत से परावर्तन का नियम सिद्ध करते हैं। यह बोर्ड में पाँच अंक का सवाल बन सकता है।", show=1),
    L("मान लीजिए समतल वेवफ्रंट A B दर्पण पर तिरछा आ रहा है। पहले A दर्पण को छूता है, और बिंदु B को दर्पण तक पहुँचने के लिए दूरी B C तय करनी है।", show=1),
    L("जितने समय में B से चलकर तरंग C पर पहुँचती है, उतने ही समय में A से निकली तरंगिका भी आगे बढ़ती है। चाल वही है, इसलिए उसकी त्रिज्या A E बराबर B C होगी।", show=2),
    L("अब C से इस तरंगिका पर स्पर्श रेखा खींचिए। यही परावर्तित वेवफ्रंट C E है।", show=3),
    L("अब त्रिभुज A B C और त्रिभुज A E C देखिए। दोनों में कोण B और कोण E समकोण हैं, कर्ण A C साझा है, और B C बराबर A E है।", show=4),
    L("इसलिए दोनों त्रिभुज सर्वांगसम हैं, और कोण B A C बराबर कोण E C A होता है। यानी आपतन कोण i बराबर परावर्तन कोण r। नियम सिद्ध हो गया।", show=4),
], chip=CH10, hold=4),

seg("refl_proof", "text", {"heading": "Proof of the law of reflection (write this in the exam)", "fs": 26, "items": [
    "Plane wavefront $AB$ meets the mirror; $B$ reaches $C$ in time $\\tau$: $BC = v\\tau$",
    "In the same time the wavelet from $A$ reaches $E$: $AE = v\\tau$, so $AE = BC$",
    "$\\triangle ABC$ and $\\triangle AEC$: $\\angle B = \\angle E = 90^\\circ$, $AC$ common, $AE = BC$",
    "Hence the triangles are congruent, so $\\angle BAC = \\angle ECA$",
    "#$i = r$ (and the incident ray, reflected ray and normal lie in one plane)"]}, [
    L("इसे परीक्षा में लिखने का क्रम ऐसे रखें। पहला: B से C तक जाने में लगा समय τ है, तो B C बराबर v τ।", show=1),
    L("दूसरा: उसी समय में A से निकली तरंगिका की त्रिज्या A E बराबर v τ है, इसलिए A E बराबर B C।", show=2),
    L("तीसरा: दोनों त्रिभुजों में समकोण, साझा कर्ण और बराबर भुजा है, यानी आर एच एस सर्वांगसमता।", show=3),
    L("चौथा: इसलिए आपतन कोण बराबर परावर्तन कोण, और आपतित किरण, परावर्तित किरण व अभिलंब एक ही तल में होते हैं।", show=5),
], chip=CH10),

seg("refraction", "diagram", {"heading": "Refraction by Huygens' principle", "name": "refraction",
    "captions": ["Waves slow down and bunch up in glass: λ shrinks, f is unchanged",
                 "Wavefront AB reaches the surface at A first; B takes time τ to reach C",
                 "In time τ the wavelet from A travels AE = v₂τ in glass",
                 "sin i / sin r = v₁ / v₂ = n"]}, [
    L("अब अपवर्तन। जब प्रकाश हवा से काँच में जाता है, तो उसकी चाल कम हो जाती है। फ्रीक्वेंसी वही रहती है, इसलिए वेवलेंथ भी कम हो जाती है। तस्वीर में देखिए, काँच में तरंगें पास-पास आ जाती हैं और दिशा मुड़ जाती है।", show=1),
    L("अब यही बात हाइगेन्स के सिद्धांत से सिद्ध करते हैं। वेवफ्रंट A B तल पर तिरछा आता है। A पहले सतह छूता है, और B को C तक पहुँचने में समय τ लगता है, यानी B C बराबर v एक गुणा τ।", show=2),
    L("इसी समय में A से निकली तरंगिका काँच के अंदर कम चाल से चलती है, इसलिए उसकी त्रिज्या A E बराबर v दो गुणा τ होगी, जो छोटी है।", show=3),
    L("C से इस तरंगिका पर स्पर्श रेखा खींचने पर अपवर्तित वेवफ्रंट C E मिलता है। अब कोण i और r देखिए।", show=3),
    L("त्रिभुज A B C में साइन i बराबर B C बटा A C, और त्रिभुज A E C में साइन r बराबर A E बटा A C। दोनों को भाग देने पर साइन i बटा साइन r बराबर v एक बटा v दो, जो अपवर्तनांक n है। यही स्नेल का नियम है।", show=4),
], chip=CH10, hold=4),

seg("refr_text", "text", {"heading": "Refraction: results to remember", "fs": 26, "items": [
    r"=\frac{\sin i}{\sin r}=\frac{BC}{AE}=\frac{v_1}{v_2}=n_{21}=\frac{n_2}{n_1}",
    r"=n_1\sin i=n_2\sin r\qquad n=\frac{c}{v}",
    r">Frequency does not change: $v = f\lambda$, so $\dfrac{v_1}{v_2}=\dfrac{\lambda_1}{\lambda_2}$",
    "Entering a denser medium: $v \\downarrow$, $\\lambda \\downarrow$, ray bends towards the normal",
    r"?Example: $\lambda = 600$ nm in air, glass $n = 1.5$. In glass: $v = 2\times10^{8}$ m/s, $\lambda = 400$ nm, $f = 5\times10^{14}$ Hz"]}, [
    L("परिणाम याद रखिए। साइन i बटा साइन r बराबर v एक बटा v दो, जो n दो एक या n दो बटा n एक के बराबर है। इसी को n एक साइन i बराबर n दो साइन r भी लिखते हैं।", show=2),
    L("दूसरा, अपवर्तन में फ्रीक्वेंसी कभी नहीं बदलती। चाल और वेवलेंथ दोनों एक ही अनुपात में बदलते हैं।", show=3),
    L("सघन माध्यम में चाल और वेवलेंथ दोनों घटते हैं, और किरण अभिलंब की ओर मुड़ती है।", show=4),
    L("उदाहरण: हवा में छह सौ नैनोमीटर का प्रकाश n बराबर एक दशमलव पाँच वाले काँच में जाता है। चाल तीन गुणा दस की घात आठ बटा एक दशमलव पाँच, यानी दो गुणा दस की घात आठ मीटर प्रति सेकंड रह जाती है, वेवलेंथ चार सौ नैनोमीटर हो जाती है, और फ्रीक्वेंसी पाँच गुणा दस की घात चौदह हर्ट्ज़ वही रहती है।", show=5),
], chip=CH10),

seg("wf_devices", "text", {"heading": "Wavefronts through lens, prism and mirror", "fs": 28, "items": [
    "Convex lens: a plane wavefront becomes a **converging spherical** wavefront (the centre is delayed more)",
    "Concave mirror: a plane wavefront becomes a converging spherical wavefront",
    "Prism: the wavefront is **tilted** (the thick base delays it)",
    "Concave lens: a plane wavefront becomes a diverging spherical wavefront"]}, [
    L("वेवफ्रंट से यह भी समझ आता है कि लेंस और दर्पण कैसे काम करते हैं। उत्तल लेंस का बीच का हिस्सा मोटा होता है, इसलिए वहाँ से गुज़रने में तरंग को ज़्यादा देर लगती है।", show=1),
    L("नतीजा यह कि समतल वेवफ्रंट, अभिसारी गोलाकार वेवफ्रंट बन जाता है, जो फ़ोकस पर मिलता है। अवतल दर्पण भी यही करता है।", show=2),
    L("प्रिज़्म में मोटा आधार तरंग को ज़्यादा रोकता है, इसलिए वेवफ्रंट तिरछा हो जाता है और प्रकाश मुड़ जाता है। अवतल लेंस उल्टा काम करके अपसारी वेवफ्रंट बनाता है।", show=4),
], chip=CH10),

seg("superposition", "diagram", {"heading": "Superposition of two coherent waves", "name": "superposition",
    "captions": ["In phase (φ = 0): amplitudes add", "Out of phase (φ = π): they cancel", "In between: partial addition"]}, [
    L("अब दो तरंगें एक ही जगह मिलती हैं तो क्या होता है, यह देखते हैं। इसे सुपरपोज़िशन का सिद्धांत कहते हैं: परिणामी विस्थापन, अलग-अलग विस्थापनों का सदिश योग होता है।", show=0),
    L("अगर दोनों तरंगें एक ही फेज़ में हैं, यानी फेज़ अंतर शून्य है, तो शिखर शिखर से मिलते हैं और परिणामी आयाम दुगना हो जाता है। यह संपोषी व्यतिकरण है।", show=1),
    L("अगर फेज़ अंतर पाई है, तो एक का शिखर दूसरी की घाटी से मिलता है, और परिणामी आयाम शून्य हो जाता है। यह विनाशी व्यतिकरण है।", show=2),
    L("बीच के फेज़ अंतर पर आयाम बीच का आता है। इसका सूत्र है दो A कोज़ाइन फाई बटा दो।", show=3),
], chip=CH10, hold=4),

seg("coherent", "text", {"heading": "Coherent and incoherent sources", "fs": 25, "items": [
    r"=I=I_1+I_2+2\sqrt{I_1I_2}\cos\phi",
    r"=I_{max}=(\sqrt{I_1}+\sqrt{I_2})^2\qquad I_{min}=(\sqrt{I_1}-\sqrt{I_2})^2",
    r"=I_1=I_2=I_0\ \Rightarrow\ I=4I_0\cos^2\frac{\phi}{2}",
    r">Coherent: constant phase difference → sustained interference with fixed bright and dark places",
    r"-Incoherent: phase changes randomly (every $\sim10^{-10}$ s) → $I = I_1 + I_2$, no fringes",
    r"-That is why two separate bulbs cannot show interference"]}, [
    L("अब आता है एक बहुत ज़रूरी विषय: कला संबद्ध यानी कोहेरेंट स्रोत। दो स्रोत कोहेरेंट तब कहलाते हैं जब उनके बीच का फेज़ अंतर समय के साथ स्थिर रहे।", show=4),
    L("ऐसे स्रोतों के लिए परिणामी तीव्रता है, I एक प्लस I दो प्लस दो रूट I एक I दो कोज़ाइन फाई। आख़िरी पद व्यतिकरण पद है।", show=1),
    L("इससे अधिकतम तीव्रता रूट I एक प्लस रूट I दो का वर्ग आती है, और न्यूनतम तीव्रता रूट I एक माइनस रूट I दो का वर्ग।", show=2),
    L("अगर दोनों की तीव्रता बराबर I नॉट हो, तो I बराबर चार I नॉट कोज़ाइन वर्ग फाई बटा दो हो जाती है। ज़्यादातर न्यूमेरिकल इसी पर आते हैं।", show=3),
    L("इसके उलट, अलग-अलग बल्बों से निकला प्रकाश इनकोहेरेंट होता है, क्योंकि परमाणुओं के उत्सर्जन का फेज़ लगभग दस की घात ऋण दस सेकंड में बदल जाता है। इसलिए तीव्रताएँ बस जुड़ती हैं, और कोई फ्रिंज नहीं दिखती।", show=6),
], chip=CH10),

seg("interf_cond", "diagram", {"heading": "Constructive and destructive interference", "name": "ripple",
    "captions": ["One source: ripples spread out evenly", "Two coherent sources: a stable interference pattern",
                 "Yellow lines: constructive (Δ = nλ). Cyan lines: destructive (Δ = (n+½)λ)"]}, [
    L("पानी की सतह पर एक स्रोत से तरंगें एक जैसी फैलती हैं।", show=1),
    L("लेकिन दो कोहेरेंट स्रोत हों, तो कई जगह तरंगें बहुत ऊँची हो जाती हैं, और कई जगह बिल्कुल शांत। यह पैटर्न समय के साथ स्थिर बना रहता है।", show=2),
    L("पीली रेखाओं पर पथांतर λ का पूर्ण गुणज है, यानी Δ बराबर n λ, फेज़ अंतर दो n पाई, और वहाँ संपोषी व्यतिकरण होता है।", show=3),
    L("नीली रेखाओं पर पथांतर आधे λ का विषम गुणज है, यानी Δ बराबर n प्लस आधा गुणा λ, फेज़ अंतर दो n प्लस एक गुणा पाई, और वहाँ विनाशी व्यतिकरण होता है।", show=3),
], chip=CH10, hold=5),

seg("interf_num", "text", {"heading": "Numericals on intensity", "fs": 26, "items": [
    r"?Q1. Two coherent sources have intensity ratio $9:1$. Find $I_{max}/I_{min}$.",
    r"=\frac{a_1}{a_2}=\sqrt{9}=3\ \Rightarrow\ \frac{I_{max}}{I_{min}}=\frac{(a_1+a_2)^2}{(a_1-a_2)^2}=\frac{(3+1)^2}{(3-1)^2}=\frac{16}{4}$",
    r"#$I_{max}:I_{min}=4:1$",
    r"?Q2. Two slits give intensity $I_0$ each. Intensity where path difference $=\lambda/3$?",
    r"=\phi=\frac{2\pi}{\lambda}\cdot\frac{\lambda}{3}=\frac{2\pi}{3},\quad I=4I_0\cos^2\frac{\pi}{3}=4I_0\cdot\frac14",
    r"#$I = I_0$"]}, [
    L("दो न्यूमेरिकल देखते हैं। पहला: दो कोहेरेंट स्रोतों की तीव्रताओं का अनुपात नौ अनुपात एक है। अधिकतम और न्यूनतम तीव्रता का अनुपात निकालिए।", show=1),
    L("तीव्रता आयाम के वर्ग के अनुपाती होती है, इसलिए आयामों का अनुपात रूट नौ, यानी तीन अनुपात एक। अब I अधिकतम बटा I न्यूनतम बराबर तीन प्लस एक का वर्ग बटा तीन माइनस एक का वर्ग, यानी सोलह बटा चार।", show=2),
    L("उत्तर है चार अनुपात एक।", show=3),
    L("दूसरा: दो स्लिटों से प्रत्येक की तीव्रता I नॉट है। जहाँ पथांतर λ बटा तीन है, वहाँ तीव्रता क्या होगी?", show=4),
    L("फेज़ अंतर बराबर दो पाई बटा λ गुणा λ बटा तीन, यानी दो पाई बटा तीन। I बराबर चार I नॉट कोज़ाइन वर्ग पाई बटा तीन। कोज़ाइन साठ डिग्री आधा है, तो वर्ग एक चौथाई, और तीव्रता सीधे I नॉट आ जाती है।", show=5),
    L("यह छोटा सवाल बोर्ड में कई बार आ चुका है, इसलिए सूत्र चार I नॉट कोज़ाइन वर्ग फाई बटा दो पक्का याद रखिए।", show=6),
], chip=CH10),
]
