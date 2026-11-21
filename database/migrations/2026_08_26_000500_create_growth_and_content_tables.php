<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('referrals', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('referrer_id')->constrained('users')->cascadeOnDelete();
            $table->string('referral_code')->unique();
            $table->foreignUuid('referred_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status')->default('active');
            $table->timestamp('used_at')->nullable();
            $table->dateTime('expires_at');
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('commissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('referral_id')->constrained('referrals')->cascadeOnDelete();
            $table->foreignUuid('referrer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->decimal('shift_earnings', 12, 2);
            $table->decimal('commission_rate', 8, 4)->default(0);
            $table->decimal('commission_amount', 12, 2);
            $table->string('status')->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('commission_audit_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('commission_id')->nullable()->constrained('commissions')->nullOnDelete();
            $table->foreignUuid('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->foreignUuid('referral_id')->nullable()->constrained('referrals')->nullOnDelete();
            $table->uuid('referrer_id');
            $table->uuid('referred_worker_id');
            $table->string('action');
            $table->uuid('actor_id')->nullable();
            $table->string('actor_role')->nullable();
            $table->decimal('shift_earnings_cents', 14, 2);
            $table->decimal('commission_rate', 8, 4);
            $table->decimal('commission_amount_cents', 14, 2);
            $table->string('previous_status')->nullable();
            $table->string('new_status')->nullable();
            $table->text('reason')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('shift_broadcasts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->string('status')->default('pending');
            $table->unsignedInteger('current_wave')->default(1);
            $table->boolean('auto_progress')->default(true);
            $table->unsignedInteger('wave_interval_hours')->nullable();
            $table->unsignedInteger('wave1_count')->nullable();
            $table->timestamp('wave1_sent_at')->nullable();
            $table->unsignedInteger('wave2_count')->nullable();
            $table->timestamp('wave2_sent_at')->nullable();
            $table->unsignedInteger('wave3_count')->nullable();
            $table->timestamp('wave3_sent_at')->nullable();
            $table->timestamps();
        });

        Schema::create('broadcast_notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('broadcast_id')->constrained('shift_broadcasts')->cascadeOnDelete();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('wave_number');
            $table->string('status')->nullable();
            $table->string('notification_type')->nullable();
            $table->string('match_reason')->nullable();
            $table->decimal('worker_score', 8, 2)->nullable();
            $table->timestamp('notified_at')->useCurrent();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('blog_posts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('author_id');
            $table->string('author_name');
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('category')->default('general');
            $table->text('excerpt')->nullable();
            $table->longText('content');
            $table->string('featured_image_url')->nullable();
            $table->string('status')->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('scheduled_for')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blog_posts');
        Schema::dropIfExists('broadcast_notifications');
        Schema::dropIfExists('shift_broadcasts');
        Schema::dropIfExists('commission_audit_logs');
        Schema::dropIfExists('commissions');
        Schema::dropIfExists('referrals');
    }
};
