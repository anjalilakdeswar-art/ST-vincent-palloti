const { embedText } = require("./embedder");

function scoreScheme(userProfile, scheme) {
  const rules = scheme.eligibility_rules || {};
  let score = 0, maxScore = 0;
  const breakdown = [];

  if (rules.occupation && rules.occupation.length) {
    maxScore += 25;
    if (rules.occupation.includes(userProfile.occupation)) {
      score += 25;
      breakdown.push({ criterion: 'Occupation', met: true, detail: `Your occupation (${userProfile.occupation}) qualifies` });
    } else {
      breakdown.push({ criterion: 'Occupation', met: false, detail: `This scheme needs: ${rules.occupation.join(' or ')}` });
    }
  }

  if (rules.income_max) {
    maxScore += 25;
    const incomeMap = { '<1L': 100000, '1-3L': 300000, '3-5L': 500000, '5-10L': 1000000, '>10L': 9999999 };
    const userIncome = incomeMap[userProfile.income_range] || 999999;
    if (userIncome <= rules.income_max) {
      score += 25;
      breakdown.push({ criterion: 'Income', met: true, detail: 'Your income is within the eligible limit' });
    } else {
      breakdown.push({ criterion: 'Income', met: false, detail: `Income must be below Rs ${(rules.income_max / 100000).toFixed(0)} lakh` });
    }
  }

  if (rules.gender && rules.gender !== 'All') {
    maxScore += 15;
    if (rules.gender === userProfile.gender) {
      score += 15;
      breakdown.push({ criterion: 'Gender', met: true, detail: 'Gender matches scheme requirement' });
    } else {
      breakdown.push({ criterion: 'Gender', met: false, detail: `This scheme is for ${rules.gender} applicants` });
    }
  }

  if (rules.age_min || rules.age_max) {
    maxScore += 20;
    const ageOk = (!rules.age_min || userProfile.age >= rules.age_min) &&
                  (!rules.age_max || userProfile.age <= rules.age_max);
    if (ageOk) {
      score += 20;
      breakdown.push({ criterion: 'Age', met: true, detail: `Age ${userProfile.age} is within range` });
    } else {
      breakdown.push({ criterion: 'Age', met: false, detail: `Age must be between ${rules.age_min || 0}-${rules.age_max || 100} years` });
    }
  }

  if (rules.caste_category && rules.caste_category.length) {
    maxScore += 15;
    if (rules.caste_category.includes(userProfile.caste_category)) {
      score += 15;
      breakdown.push({ criterion: 'Category', met: true, detail: `${userProfile.caste_category} category qualifies` });
    } else {
      breakdown.push({ criterion: 'Category', met: false, detail: `Requires: ${rules.caste_category.join(' / ')}` });
    }
  }

  if (rules.is_bpl) {
    maxScore += 10;
    if (userProfile.is_bpl) {
      score += 10;
      breakdown.push({ criterion: 'BPL Status', met: true, detail: 'BPL card holder gets priority' });
    } else {
      breakdown.push({ criterion: 'BPL Status', met: false, detail: 'BPL card holders are preferred' });
    }
  }

  const confidence = maxScore > 0 ? Math.round((score / maxScore) * 100) : 65;
  return { confidence, breakdown };
}

const profileEmbeddingCache = new Map();

async function semanticEligibilityScore(eligibilityText, userProfile) {
  if (!userProfile) return 50;

  const profileDesc = [
    userProfile.age && `${userProfile.age} years old`,
    userProfile.gender,
    userProfile.occupation,
    userProfile.state && `from ${userProfile.state}`,
    userProfile.income_range && `annual income ${userProfile.income_range}`,
    userProfile.caste_category,
    userProfile.is_bpl && "below poverty line",
    userProfile.has_land && "owns agricultural land",
  ].filter(Boolean).join(", ");

  if (!profileDesc) return 50;

  const cacheKey = profileDesc;
  let profileEmb = profileEmbeddingCache.get(cacheKey);
  if (!profileEmb) {
    profileEmb = await embedText(profileDesc);
    profileEmbeddingCache.set(cacheKey, profileEmb);
  }

  const eligEmb = await embedText(eligibilityText);

  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < profileEmb.length; i++) {
    dot += profileEmb[i] * eligEmb[i];
    magA += profileEmb[i] * profileEmb[i];
    magB += eligEmb[i] * eligEmb[i];
  }
  const similarity = dot / (Math.sqrt(magA) * Math.sqrt(magB) + 1e-10);
  return Math.round(similarity * 100);
}

async function hybridScore(scheme, userProfile) {
  const { confidence, breakdown } = scoreScheme(userProfile, scheme);
  const eligRulesStr = typeof scheme.eligibility_rules === 'object' ? JSON.stringify(scheme.eligibility_rules) : scheme.eligibility_rules || scheme.description;
  const semScore = await semanticEligibilityScore(eligRulesStr, userProfile);
  const finalScore = Math.round((confidence * 0.6) + (semScore * 0.4));
  return { confidence: finalScore, breakdown };
}

function explainScore(scheme, userProfile) {
  if (!userProfile) return ["No profile provided to assess eligibility."];
  const reasons = [];
  
  if (userProfile.occupation && userProfile.occupation === "Farmer" &&
      scheme.category === "agriculture")
    reasons.push("✅ Occupation matches (Farmer)");
    
  if (userProfile.income_range && ["<1L", "1-3L"].includes(userProfile.income_range) &&
      scheme.name.toLowerCase().includes("bpl"))
    reasons.push("✅ Income qualifies");
    
  if (userProfile.is_bpl)
    reasons.push("✅ BPL status qualifies");
    
  if (userProfile.gender === "Female" &&
      ["women", "Girl Child"].includes(scheme.category))
    reasons.push("✅ Gender matches (women's scheme)");
    
  if (scheme.state && scheme.state.toLowerCase() === "central")
    reasons.push("✅ Central scheme — all states eligible");
  else if (userProfile.state && scheme.state === userProfile.state)
    reasons.push(`✅ State matches (${scheme.state})`);

  if(reasons.length === 0) reasons.push("ℹ️ Generalized match based on your basic profile");
  return reasons;
}

module.exports = { scoreScheme, hybridScore, explainScore };
