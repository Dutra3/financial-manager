package gd.software.financial_manager.infrastructure.persistence.repository;

import gd.software.financial_manager.infrastructure.persistence.relational.ProfilePhotoRow;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProfilePhotoRepository extends JpaRepository<ProfilePhotoRow, UUID> {
}
