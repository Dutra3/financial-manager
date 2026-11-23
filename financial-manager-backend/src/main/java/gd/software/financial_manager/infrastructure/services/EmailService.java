package gd.software.financial_manager.infrastructure.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String frontendUrl;
    private final String mailHost;

    @Autowired
    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider,
                        @Value("${app.frontend-url:http://localhost:3000}") String frontendUrl,
                        @Value("${spring.mail.host:}") String mailHost) {
        this.mailSenderProvider = mailSenderProvider;
        this.frontendUrl = frontendUrl;
        this.mailHost = mailHost;
    }

    public void sendPasswordReset(String email, String token) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailHost == null || mailHost.isBlank()) {
            // No SMTP configured (local/dev): fall back to logging the token.
            logger.info("Password reset token for {}: {}", email, token);
            return;
        }

        String resetUrl = frontendUrl + "/forgot-password?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Financial Manager - Password reset");
        message.setText("""
                You requested a password reset.

                Open this link to choose a new password (valid for 30 minutes):
                %s

                If you did not request this, you can ignore this email.""".formatted(resetUrl));

        try {
            mailSender.send(message);
            logger.info("Password reset email sent to {}", email);
        } catch (MailException e) {
            logger.warn("Failed to send password reset email to {}: {}", email, e.getMessage());
        }
    }
}
