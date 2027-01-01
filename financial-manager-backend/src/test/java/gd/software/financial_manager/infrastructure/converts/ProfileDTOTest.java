package gd.software.financial_manager.infrastructure.converts;

import gd.software.financial_manager.domain.model.Profile;
import gd.software.financial_manager.infrastructure.dtos.ProfileDTO;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class ProfileDTOTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private ProfileDTO dto(String name, String profession, BigDecimal salary, Integer payDay, BigDecimal goal) {
        return new ProfileDTO(null, name, profession, salary, payDay, BigDecimal.ZERO, goal, "BRL", "dark");
    }

    @Test
    void missing_payday_defaults_to_the_first() {
        Profile profile = DtoToProfile.convert(dto("Ana Souza", "Dev", new BigDecimal("1000"), null, new BigDecimal("5000")));

        assertThat(profile.payday()).isEqualTo(1);
    }

    @Test
    void payday_is_optional_in_validation() {
        assertThat(validator.validate(dto("Ana Souza", "Dev", new BigDecimal("1000"), null, new BigDecimal("5000")))).isEmpty();
    }

    @Test
    void everything_else_is_required() {
        assertThat(validator.validate(dto("", "Dev", new BigDecimal("1000"), 5, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(dto("Ana", " ", new BigDecimal("1000"), 5, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(dto("Ana", "Dev", null, 5, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(dto("Ana", "Dev", new BigDecimal("1000"), 5, null))).isNotEmpty();
    }

    @Test
    void payday_must_be_a_valid_day_and_amounts_cannot_be_negative() {
        assertThat(validator.validate(dto("Ana", "Dev", new BigDecimal("1000"), 0, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(dto("Ana", "Dev", new BigDecimal("1000"), 32, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(dto("Ana", "Dev", new BigDecimal("-1"), 5, new BigDecimal("5000")))).isNotEmpty();
        assertThat(validator.validate(new ProfileDTO(null, "Ana", "Dev", BigDecimal.ONE, 5, new BigDecimal("-1"), BigDecimal.ONE, "BRL", "dark"))).isNotEmpty();
    }
}
