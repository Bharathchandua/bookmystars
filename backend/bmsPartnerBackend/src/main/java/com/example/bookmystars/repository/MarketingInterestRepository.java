package com.example.bookmystars.repository;

import com.example.bookmystars.model.MarketingInterest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MarketingInterestRepository extends JpaRepository<MarketingInterest, Long> {

    List<MarketingInterest> findByCampaignIdOrderByCreatedAtDesc(Long campaignId);

    long countByCampaignId(Long campaignId);

    boolean existsByCampaignIdAndUserId(Long campaignId, Long userId);

    boolean existsByCampaignIdAndUserEmailIgnoreCase(Long campaignId, String userEmail);

    Optional<MarketingInterest> findFirstByCampaignIdAndUserId(Long campaignId, Long userId);

    Optional<MarketingInterest> findFirstByCampaignIdAndUserEmailIgnoreCase(Long campaignId, String userEmail);

    List<MarketingInterest> findByUserId(Long userId);

    List<MarketingInterest> findByUserEmailIgnoreCase(String userEmail);
}
