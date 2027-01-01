-- "month"/"year" alone are reserved-ish in some databases; align with budget_month/budget_year.
ALTER TABLE gd_monthly_closing RENAME COLUMN month TO closing_month;
ALTER TABLE gd_monthly_closing RENAME COLUMN year TO closing_year;
