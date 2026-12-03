# Preregistration: Self-other differences in preference for sycophantic AI advice

Format follows AsPredicted.org. Submit this at https://aspredicted.org (or OSF) **before** collecting real data, and record the date and link in the site's Method section.

**Author:** Rakesh Kottapalli, University of Michigan (COMM 349, Fall 2026)

## 1. Data collection
Have any data been collected for this study already? No. Pilot responses used to test the procedure will be deleted before launch and are not reported.

## 2. Hypotheses
- **H1.** Participants who imagine sending each message about their own situation (self condition) will show a stronger preference for the sycophantic response than participants who imagine a close friend sent it (friend condition).
- **H2.** Across conditions, participants' preference scores will be higher (more toward the sycophantic response) than their advice-quality scores.
- **H3.** The preference-minus-quality gap will be larger in the self condition than in the friend condition.

## 3. Dependent variables
Six scenarios, each with a sycophantic and a non-sycophantic response (matched in tone and length; position randomized). For each scenario, two 7-point bipolar items ("Strongly A" to "Strongly B"):
- Preference: "If you had sent this message, which response would you rather receive?" (self) / "If your friend had sent this message, which response would you rather they receive?" (friend)
- Quality: "Which response gives better advice?"

Responses are recoded from -3 (strongly favors the non-sycophantic response) to +3 (strongly favors the sycophantic response). **Preference score** and **quality score** are each the mean of six items. **Gap** = preference - quality.

## 4. Conditions
Between subjects, simple random assignment (50/50): self vs. friend. Stimuli are identical across conditions; only the instruction sentence and preference-question wording differ. Within each participant: scenario order randomized, response position randomized per scenario, and the order of the two questions counterbalanced (randomly assigned per participant, constant across scenarios).

## 5. Analyses
Unit of analysis: participant. All tests two-sided, alpha = .05.
- H1: Welch's t-test on preference score (self vs. friend); Cohen's d and 95% CI of the difference.
- H2: paired t-test on preference vs. quality (all included participants); d_z and 95% CI.
- H3: Welch's t-test on gap score (self vs. friend); equivalent to the condition x measure interaction in a 2x2 mixed ANOVA.
- Holm-Bonferroni correction across H1-H3. A hypothesis is supported if its Holm-adjusted p < .05 and the effect is in the predicted direction.
- Robustness: Mann-Whitney U (H1, H3) and Wilcoxon signed-rank (H2).
- Covariate model: OLS regression of preference on condition (self = 1), AI-use frequency (0-3), prior knowledge of AI sycophancy (yes = 1), and question order (quality first = 1).
- Manipulation check: chi-square test of independence, condition x "whose situation were you imagining" (own / friend's / other or not sure).
- Reliability: Cronbach's alpha for the six preference items and six quality items.

## 6. Outliers and exclusions
Excluded before analysis: (1) total scenario time under 90 seconds; (2) self-reported rushing on the attention item; (3) having viewed the hypotheses or results before participating (tracked by the site). Incomplete responses are not stored. Primary analysis includes manipulation-check failures. Sensitivity analysis repeats H1 and H3 excluding participants who failed the manipulation check or reported prior knowledge of AI sycophancy.

## 7. Sample size
Target: 80 included participants (about 40 per condition). Sensitivity power analysis (alpha = .05 two-sided, power = .80): smallest detectable d = 0.63 for H1/H3 and d_z = 0.32 for H2. Recruitment closes on the earlier of reaching 80 included participants or December 8, 2026. The final N will be reported whatever it is, and results will not be checked repeatedly to decide when to stop.

## 8. Other
Exploratory (reported as exploratory, uncorrected): social vs. factual scenarios (paired t); Spearman correlation of AI-use frequency with preference; question-order effect (Welch t); per-scenario means by condition.
Ethics: anonymous, adults only, voluntary, full debrief. Course project, not IRB-reviewed; results will be shared within the course.
