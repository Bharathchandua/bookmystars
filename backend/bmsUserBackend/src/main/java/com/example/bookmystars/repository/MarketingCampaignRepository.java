package com.example.bookmystars.repository;

import com.example.bookmystars.model.MarketingCampaign;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MarketingCampaignRepository extends JpaRepository<MarketingCampaign, Long> {

    List<MarketingCampaign> findAllByOrderByCreatedAtDesc();

    List<MarketingCampaign> findByIsActiveTrueOrderByCreatedAtDesc();

    @Query("SELECT c FROM MarketingCampaign c WHERE c.isActive = true AND " +
            "(UPPER(c.targetRole) = 'ALL' OR UPPER(c.targetRole) = UPPER(:role)) AND " +
            "(c.targetCraft IS NULL OR UPPER(c.targetCraft) = 'ALL' OR UPPER(c.targetCraft) = UPPER(:craft)) " +
            "ORDER BY c.createdAt DESC")
    List<MarketingCampaign> findFeedByRoleAndCraft(@Param("role") String role, @Param("craft") String craft);

    @Query("SELECT c FROM MarketingCampaign c WHERE c.isActive = true AND " +
            "(UPPER(c.targetRole) = 'ALL' OR UPPER(c.targetRole) = UPPER(:role)) " +
            "ORDER BY c.createdAt DESC")
    List<MarketingCampaign> findFeedByRole(@Param("role") String role);
}
