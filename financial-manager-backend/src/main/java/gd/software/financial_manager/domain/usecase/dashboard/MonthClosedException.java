package gd.software.financial_manager.domain.usecase.dashboard;

public class MonthClosedException extends RuntimeException {

    public MonthClosedException(int month, int year) {
        super(String.format("Month %02d/%d is closed. Reopen it before changing its transactions.", month, year));
    }
}
