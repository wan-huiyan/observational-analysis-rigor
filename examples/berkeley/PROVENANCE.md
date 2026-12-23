# Provenance: ucb_admissions.csv

- **What it is:** applicants to the six largest graduate departments at UC Berkeley in 1973, counted by
  department, sex and admission. Public, aggregate, no individuals. Not synthetic.
- **Source:** https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/UCBAdmissions.csv
  (the Rdatasets copy of the `UCBAdmissions` data set in R's `datasets` package)
- **Downloaded:** 2026-12-23 with `curl`, unchanged.
- **Original publication:** Bickel, P. J., Hammel, E. A. and O'Connell, J. W. (1975). Sex bias in graduate
  admissions: data from Berkeley. *Science* 187, 398-403. doi:10.1126/science.187.4175.398
- **Licence:** R's `datasets` package is part of R and is distributed under GPL-2 | GPL-3; Rdatasets is GPL-3.
  The 24 rows are published counts. The MIT licence of this repository does not cover this file.
- **Checked:** `analyze.py` refuses to report unless the totals equal those in R's documentation
  (1198 of 2691 men and 557 of 1835 women admitted).
