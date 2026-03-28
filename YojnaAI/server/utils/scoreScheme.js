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

module.exports = scoreScheme;
